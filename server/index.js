import express from 'express'
import cookieParser from 'cookie-parser'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { db } from './db.js'
import { seedIfEmpty } from './seed.js'
import { hashPassword, verifyPassword, randomToken } from './security.js'
import { createSession, destroySession, currentUser, requireAuth, requireAdmin, originGuard, rateLimit } from './auth.js'
import {
  HttpError, LEAD_STATUSES, QUOTE_STATUSES, PRODUCT_CATEGORIES, FOLLOWUP_TYPES,
  str, email, phone, num, oneOf, slugify, parseJsonArray,
} from './validators.js'
import { streamQuotationPdf } from './pdf.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
await seedIfEmpty()

const app = express()
app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use(express.json({ limit: '256kb' }))
app.use(cookieParser())
app.use(originGuard)

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  next()
})

const ok = (res, data, status = 200) => res.status(status).json({ data })

async function nextLeadCode() {
  let n = 1000 + (await db.prepare('SELECT COUNT(*)::int AS c FROM leads').get()).c + 1
  while (await db.prepare('SELECT 1 FROM leads WHERE code = ?').get('LD-' + n)) n++
  return 'LD-' + n
}

async function nextQuoteNumber() {
  const year = new Date().getFullYear()
  let seq = (await db.prepare("SELECT COUNT(*)::int AS c FROM quotations WHERE number LIKE ?").get(`QUO-${year}-%`)).c + 1
  let number = `QUO-${year}-${String(seq).padStart(4, '0')}`
  while (await db.prepare('SELECT 1 FROM quotations WHERE number = ?').get(number)) {
    seq++
    number = `QUO-${year}-${String(seq).padStart(4, '0')}`
  }
  return number
}

async function addFollowup(leadId, type, note, createdBy) {
  await db.prepare('INSERT INTO followups (lead_id, type, note, created_by) VALUES (?, ?, ?, ?)')
    .run(leadId, type, note, createdBy || 'Sistem')
  await db.prepare("UPDATE leads SET updated_at = datetime('now') WHERE id = ?").run(leadId)
}

function mapProduct(p) {
  if (!p) return null
  return {
    ...p,
    specs: parseJsonArray(p.specs, []),
    bom: parseJsonArray(p.bom, []),
    featured: !!p.featured,
    active: !!p.active,
  }
}

function mapProject(p) {
  if (!p) return null
  return { ...p, scope: parseJsonArray(p.scope, []), featured: !!p.featured }
}

async function getQuoteByToken(token) {
  const quote = await db.prepare('SELECT * FROM quotations WHERE token = ?').get(token)
  if (!quote) return null
  quote.items = await db.prepare('SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY id').all(quote.id)
  return quote
}

async function getQuoteById(id) {
  const quote = await db.prepare('SELECT * FROM quotations WHERE id = ?').get(id)
  if (!quote) return null
  quote.items = await db.prepare('SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY id').all(quote.id)
  const lead = quote.lead_id ? await db.prepare('SELECT id, code, name, status FROM leads WHERE id = ?').get(quote.lead_id) : null
  quote.lead = lead || null
  return quote
}

function validateLeadInput(body, { admin = false } = {}) {
  const name = str(body.name, { field: 'Nama lengkap', min: 2, max: 100, required: true })
  const phoneValue = phone(body.phone)
  const emailValue = email(body.email, { required: false })
  const company = str(body.company, { field: 'Perusahaan', max: 120 })
  const message = str(body.message, { field: 'Pesan', min: 10, max: 2000, required: true })
  const source = str(body.source, { field: 'Sumber', max: 40 }) || 'Kontak'
  const productInterest = str(body.productInterest, { field: 'Produk diminati', max: 160 })
  const budget = num(body.budget, { field: 'Estimasi anggaran', min: 0, max: 1e14, required: false, fallback: 0 })
  let status = 'New Lead'
  if (admin && body.status !== undefined) status = oneOf(body.status, LEAD_STATUSES, 'Status lead')
  return { name, phone: phoneValue, email: emailValue, company, message, source, productInterest, budget, status }
}

// ---------------------------------------------------------------- PUBLIC API

app.get('/api/health', async (req, res) => {
  const dbOk = (await db.prepare('SELECT 1 AS ok').get()).ok === 1
  ok(res, { status: 'ok', database: dbOk ? 'connected' : 'error', time: new Date().toISOString() })
})

app.get('/api/public/home', async (req, res) => {
  const featuredProducts = (await db.prepare('SELECT * FROM products WHERE active = 1 AND featured = 1 ORDER BY category, id LIMIT 6').all()).map(mapProduct)
  const featuredProjects = (await db.prepare('SELECT * FROM projects WHERE featured = 1 ORDER BY year DESC, id LIMIT 4').all()).map(mapProject)
  const latestProjects = (await db.prepare('SELECT * FROM projects ORDER BY year DESC, id DESC LIMIT 8').all()).map(mapProject)
  const stats = {
    projects: (await db.prepare('SELECT COUNT(*)::int AS c FROM projects').get()).c,
    products: (await db.prepare('SELECT COUNT(*)::int AS c FROM products WHERE active = 1').get()).c,
    categories: (await db.prepare('SELECT COUNT(DISTINCT category)::int AS c FROM products WHERE active = 1').get()).c,
    leads: (await db.prepare('SELECT COUNT(*)::int AS c FROM leads').get()).c,
  }
  ok(res, { featuredProducts, featuredProjects, latestProjects, stats })
})

app.get('/api/public/products', async (req, res) => {
  const search = str(req.query.search, { field: 'Pencarian', max: 80 })
  const category = str(req.query.category, { field: 'Kategori', max: 30 })
  const subcategory = str(req.query.subcategory, { field: 'Subkategori', max: 80 })
  const sort = str(req.query.sort, { field: 'Urutan', max: 20 }) || 'featured'
  const min = req.query.min ? num(req.query.min, { field: 'Harga minimum', min: 0 }) : null
  const max = req.query.max ? num(req.query.max, { field: 'Harga maksimum', min: 0 }) : null
  const featuredOnly = req.query.featured === '1'

  const where = ['active = 1']
  const params = []
  if (search) {
    where.push('(name ILIKE ? OR short_desc ILIKE ? OR subcategory ILIKE ? OR sku ILIKE ?)')
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`)
  }
  if (category && PRODUCT_CATEGORIES.includes(category)) { where.push('category = ?'); params.push(category) }
  if (subcategory) { where.push('subcategory = ?'); params.push(subcategory) }
  if (min !== null) { where.push('price >= ?'); params.push(min) }
  if (max !== null) { where.push('price <= ?'); params.push(max) }
  if (featuredOnly) where.push('featured = 1')

  const orderBy = {
    featured: 'featured DESC, id ASC',
    newest: 'id DESC',
    price_asc: 'price ASC',
    price_desc: 'price DESC',
    name: 'name ASC',
  }[sort] || 'featured DESC, id ASC'

  const items = (await db.prepare(`SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY ${orderBy}`).all(...params)).map(mapProduct)
  const subcats = await db.prepare('SELECT category, subcategory, COUNT(*)::int AS total FROM products WHERE active = 1 GROUP BY category, subcategory ORDER BY category, subcategory').all()
  ok(res, { items, total: items.length, subcategories: subcats })
})

app.get('/api/public/products/:slug', async (req, res) => {
  const product = await db.prepare('SELECT * FROM products WHERE slug = ? AND active = 1').get(req.params.slug)
  if (!product) throw new HttpError(404, 'Produk tidak ditemukan.')
  const related = (await db.prepare('SELECT * FROM products WHERE active = 1 AND category = ? AND id != ? ORDER BY featured DESC, id LIMIT 3')
    .all(product.category, product.id)).map(mapProduct)
  ok(res, { product: mapProduct(product), related })
})

app.get('/api/public/projects', async (req, res) => {
  const category = str(req.query.category, { field: 'Kategori', max: 60 })
  const params = []
  let sql = 'SELECT * FROM projects'
  if (category) { sql += ' WHERE category = ?'; params.push(category) }
  sql += ' ORDER BY year DESC, id DESC'
  const items = (await db.prepare(sql).all(...params)).map(mapProject)
  const categories = await db.prepare('SELECT category, COUNT(*)::int AS total FROM projects GROUP BY category ORDER BY category').all()
  ok(res, { items, total: items.length, categories })
})

app.get('/api/public/projects/:slug', async (req, res) => {
  const project = await db.prepare('SELECT * FROM projects WHERE slug = ?').get(req.params.slug)
  if (!project) throw new HttpError(404, 'Proyek tidak ditemukan.')
  const related = (await db.prepare('SELECT * FROM projects WHERE id != ? ORDER BY featured DESC, year DESC LIMIT 3').all(project.id)).map(mapProject)
  ok(res, { project: mapProject(project), related })
})

app.post('/api/public/leads', rateLimit({ windowMs: 60 * 60 * 1000, max: 12, key: 'lead' }), async (req, res) => {
  const input = validateLeadInput(req.body || {})
  const code = await nextLeadCode()
  const message = input.message + (input.productInterest ? `\n\nProduk diminati: ${input.productInterest}` : '')
  const result = await db.prepare(`INSERT INTO leads
    (code, name, email, phone, company, message, source, status, product_interest, budget)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'New Lead', ?, ?)`).run(
    code, input.name, input.email, input.phone, input.company, message, input.source, input.productInterest, input.budget
  )
  await addFollowup(Number(result.lastInsertRowid), 'Lead Masuk', `Lead masuk melalui ${input.source}.`, 'Sistem')
  ok(res, { id: Number(result.lastInsertRowid), code, message: 'Terima kasih! Tim kami akan menghubungi Anda dalam 1x24 jam kerja.' }, 201)
})

app.post('/api/public/quotations', rateLimit({ windowMs: 60 * 60 * 1000, max: 15, key: 'quote' }), requireAuth, async (req, res) => {
  const body = req.body || {}
  const customerName = str(body.customerName, { field: 'Nama lengkap', min: 2, max: 100, required: true })
  const customerPhone = phone(body.customerPhone, { field: 'Nomor WhatsApp' })
  const customerEmail = email(body.customerEmail, { required: false })
  const customerCompany = str(body.customerCompany, { field: 'Perusahaan', max: 120 })
  const projectName = str(body.projectName, { field: 'Nama proyek', min: 3, max: 160, required: true })
  const projectLocation = str(body.projectLocation, { field: 'Lokasi proyek', max: 160 })
  const notes = str(body.notes, { field: 'Catatan', max: 1000 })

  if (!Array.isArray(body.items) || body.items.length === 0) throw new HttpError(422, 'Pilih minimal satu item untuk estimasi.')
  if (body.items.length > 40) throw new HttpError(422, 'Maksimal 40 item dalam satu estimasi.')

  const products = []
  for (const raw of body.items) {
    const productId = num(raw.productId, { field: 'ID produk', min: 1 })
    const qty = num(raw.qty, { field: 'Jumlah', min: 0.01, max: 100000 })
    const product = await db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(productId)
    if (!product) throw new HttpError(422, `Produk #${productId} tidak tersedia.`)
    if (qty < product.min_order) throw new HttpError(422, `Jumlah minimum untuk ${product.name} adalah ${product.min_order} ${product.unit}.`)
    products.push({ product, qty })
  }

  const subtotal = Math.round(products.reduce((s, it) => s + it.product.price * it.qty, 0))
  const discount = 0
  const discountPercent = 0
  const taxRate = 11
  const taxAmount = Math.round(subtotal * taxRate / 100)
  const total = subtotal + taxAmount

  const number = await nextQuoteNumber()
  const token = randomToken(24)
  const validUntil = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  const interest = products.slice(0, 2).map(p => p.product.name).join(', ') + (products.length > 2 ? ` +${products.length - 2} lainnya` : '')
  const leadMessage = `Permintaan quotation ${number} untuk proyek "${projectName}". Item: ${products.map(p => `${p.product.name} (${p.qty} ${p.product.unit})`).join(', ')}.`
  const code = await nextLeadCode()

  const leadRes = await db.prepare(`INSERT INTO leads
    (code, name, email, phone, company, message, source, status, product_interest, budget)
    VALUES (?, ?, ?, ?, ?, ?, 'Estimator RAB', 'Quotation Sent', ?, ?)`).run(
    code, customerName, customerEmail, customerPhone, customerCompany, leadMessage, interest.slice(0, 160), total
  )
  const leadId = Number(leadRes.lastInsertRowid)

  const quoteRes = await db.prepare(`INSERT INTO quotations
    (number, token, lead_id, user_id, customer_name, customer_email, customer_phone, customer_company,
     project_name, project_location, notes, subtotal, discount, discount_percent, tax_rate, tax_amount, total, status, valid_until)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sent', ?)`).run(
    number, token, leadId, req.user.id, customerName, customerEmail, customerPhone, customerCompany,
    projectName, projectLocation, notes, subtotal, discount, discountPercent, taxRate, taxAmount, total, validUntil
  )
  const quoteId = Number(quoteRes.lastInsertRowid)
  const insItem = await db.prepare('INSERT INTO quotation_items (quotation_id, product_id, name, sku, unit, price, qty, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
  for (const { product, qty } of products) {
    insItem.run(quoteId, product.id, product.name, product.sku, product.unit, product.price, qty, Math.round(product.price * qty))
  }
  await addFollowup(leadId, 'Quotation', `Quotation ${number} dibuat otomatis dari Estimator RAB. Total ${total.toLocaleString('id-ID')}.`, 'Sistem')

  const quote = await getQuoteByToken(token)
  ok(res, { quotation: quote, leadCode: code, publicUrl: `/quotation/${token}` }, 201)
})

app.get('/api/public/quotations/:token', async (req, res) => {
  const quote = await getQuoteByToken(req.params.token)
  if (!quote) throw new HttpError(404, 'Quotation tidak ditemukan.')
  ok(res, { quotation: quote })
})

app.get('/api/public/quotations/:token/pdf', async (req, res) => {
  const quote = await getQuoteByToken(req.params.token)
  if (!quote) throw new HttpError(404, 'Quotation tidak ditemukan.')
  streamQuotationPdf(res, quote, quote.items)
})

// ---------------------------------------------------------------- AUTH

app.post('/api/auth/register', rateLimit({ windowMs: 60 * 60 * 1000, max: 8, key: 'register' }), async (req, res) => {
  const body = req.body || {}
  const name = str(body.name, { field: 'Nama lengkap', min: 2, max: 100, required: true })
  const emailValue = email(body.email, { field: 'Email', required: true })
  const password = str(body.password, { field: 'Password', min: 8, max: 200, required: true })
  if (await db.prepare('SELECT 1 FROM users WHERE email = ?').get(emailValue)) {
    throw new HttpError(409, 'Email sudah terdaftar. Silakan login.')
  }
  const result = await db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')")
    .run(name, emailValue, hashPassword(password))
  const userId = Number(result.lastInsertRowid)
  await createSession(res, userId)
  ok(res, { user: { id: userId, name, email: emailValue, role: 'customer' } }, 201)
})

app.post('/api/auth/login', rateLimit({ windowMs: 10 * 60 * 1000, max: 10, key: 'login' }), async (req, res) => {
  const body = req.body || {}
  const emailValue = email(body.email, { field: 'Email', required: true })
  const password = str(body.password, { field: 'Password', min: 1, max: 200, required: true })
  const user = await db.prepare('SELECT * FROM users WHERE email = ?').get(emailValue)
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new HttpError(401, 'Email atau password salah.')
  }
  await createSession(res, user.id)
  ok(res, { user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

app.post('/api/auth/logout', async (req, res) => {
  await destroySession(req, res)
  ok(res, { message: 'Logout berhasil.' })
})

app.get('/api/auth/me', async (req, res) => {
  const user = await currentUser(req)
  if (!user) throw new HttpError(401, 'Belum login.')
  ok(res, { user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

// ---------------------------------------------------------------- ADMIN

const admin = express.Router()
admin.use(requireAdmin)

admin.get('/summary', async (req, res) => {
  const counts = Object.fromEntries(LEAD_STATUSES.map(s => [s, 0]))
  for (const row of await db.prepare('SELECT status, COUNT(*)::int AS c FROM leads GROUP BY status').all()) counts[row.status] = row.c
  const totalLeads = Object.values(counts).reduce((a, b) => a + b, 0)
  const newThisMonth = (await db.prepare("SELECT COUNT(*)::int AS c FROM leads WHERE to_char(created_at, 'YYYY-MM') = to_char(NOW(), 'YYYY-MM')").get()).c
  const pipelineValue = (await db.prepare("SELECT COALESCE(SUM(budget),0)::float8 AS v FROM leads WHERE status IN ('New Lead','Contacted','Quotation Sent')").get()).v
  const wonValue = (await db.prepare("SELECT COALESCE(SUM(total),0)::float8 AS v FROM quotations WHERE status = 'Accepted'").get()).v +
    (await db.prepare("SELECT COALESCE(SUM(total),0)::float8 AS v FROM quotations WHERE lead_id IN (SELECT id FROM leads WHERE status = 'Deal') AND status != 'Accepted'").get()).v
  const quotationCounts = Object.fromEntries(QUOTE_STATUSES.map(s => [s, 0]))
  for (const row of await db.prepare('SELECT status, COUNT(*)::int AS c FROM quotations GROUP BY status').all()) quotationCounts[row.status] = row.c
  const recentLeads = await db.prepare('SELECT * FROM leads ORDER BY created_at DESC, id DESC LIMIT 6').all()
  const recentFollowups = await db.prepare(`
    SELECT f.*, l.name AS lead_name, l.code AS lead_code FROM followups f
    JOIN leads l ON l.id = f.lead_id ORDER BY f.created_at DESC, f.id DESC LIMIT 8`).all()
  const monthly = await db.prepare(`
    SELECT to_char(created_at, 'YYYY-MM') AS month, COUNT(*)::int AS total
    FROM leads WHERE created_at >= date_trunc('month', NOW() - interval '5 months')
    GROUP BY month ORDER BY month`).all()
  const productCount = (await db.prepare('SELECT COUNT(*)::int AS c FROM products WHERE active = 1').get()).c
  const projectCount = (await db.prepare('SELECT COUNT(*)::int AS c FROM projects').get()).c
  const quotationTotal = (await db.prepare('SELECT COUNT(*)::int AS c FROM quotations').get()).c

  ok(res, {
    leads: { total: totalLeads, byStatus: counts, newThisMonth, pipelineValue, wonValue },
    quotations: { total: quotationTotal, byStatus: quotationCounts },
    catalog: { products: productCount, projects: projectCount },
    recentLeads, recentFollowups, monthly,
  })
})

admin.get('/leads', async (req, res) => {
  const search = str(req.query.search, { field: 'Pencarian', max: 80 })
  const status = str(req.query.status, { field: 'Status', max: 30 })
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 12))
  const where = []
  const params = []
  if (search) {
    where.push('(name ILIKE ? OR email ILIKE ? OR phone ILIKE ? OR company ILIKE ? OR code ILIKE ?)')
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`)
  }
  if (status && LEAD_STATUSES.includes(status)) { where.push('status = ?'); params.push(status) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  const total = (await db.prepare(`SELECT COUNT(*)::int AS c FROM leads ${whereSql}`).get(...params)).c
  const items = await db.prepare(`SELECT * FROM leads ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit)
  const counts = Object.fromEntries(LEAD_STATUSES.map(s => [s, 0]))
  for (const row of await db.prepare('SELECT status, COUNT(*)::int AS c FROM leads GROUP BY status').all()) counts[row.status] = row.c
  ok(res, { items, total, page, pages: Math.max(1, Math.ceil(total / limit)), counts })
})

admin.post('/leads', async (req, res) => {
  const input = validateLeadInput(req.body || {}, { admin: true })
  const result = await db.prepare(`INSERT INTO leads
    (code, name, email, phone, company, message, source, status, product_interest, budget, assigned_to)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    await nextLeadCode(), input.name, input.email, input.phone, input.company, input.message,
    input.source || 'Manual', input.status, input.productInterest, input.budget, req.user.name
  )
  const id = Number(result.lastInsertRowid)
  await addFollowup(id, 'Lead Masuk', 'Lead ditambahkan manual oleh admin.', req.user.name)
  ok(res, { lead: await db.prepare('SELECT * FROM leads WHERE id = ?').get(id) }, 201)
})

admin.get('/leads/:id', async (req, res) => {
  const lead = await db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id)
  if (!lead) throw new HttpError(404, 'Lead tidak ditemukan.')
  lead.followups = await db.prepare('SELECT * FROM followups WHERE lead_id = ? ORDER BY created_at DESC, id DESC').all(lead.id)
  lead.quotations = await db.prepare('SELECT id, number, token, total, status, created_at, project_name FROM quotations WHERE lead_id = ? ORDER BY id DESC').all(lead.id)
  ok(res, { lead })
})

admin.patch('/leads/:id', async (req, res) => {
  const lead = await db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id)
  if (!lead) throw new HttpError(404, 'Lead tidak ditemukan.')
  const status = oneOf(req.body?.status, LEAD_STATUSES, 'Status lead')
  if (status === lead.status) {
    return ok(res, { lead, message: 'Status tidak berubah.' })
  }
  await db.prepare("UPDATE leads SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, lead.id)
  await addFollowup(lead.id, 'Catatan', `Status lead diubah dari "${lead.status}" menjadi "${status}".`, req.user.name)
  ok(res, { lead: await db.prepare('SELECT * FROM leads WHERE id = ?').get(lead.id), message: `Status diubah menjadi ${status}.` })
})

admin.delete('/leads/:id', async (req, res) => {
  const lead = await db.prepare('SELECT id FROM leads WHERE id = ?').get(req.params.id)
  if (!lead) throw new HttpError(404, 'Lead tidak ditemukan.')
  await db.prepare('DELETE FROM leads WHERE id = ?').run(lead.id)
  ok(res, { message: 'Lead dihapus.' })
})

admin.post('/leads/:id/followups', async (req, res) => {
  const lead = await db.prepare('SELECT id FROM leads WHERE id = ?').get(req.params.id)
  if (!lead) throw new HttpError(404, 'Lead tidak ditemukan.')
  const type = oneOf(req.body?.type || 'Catatan', FOLLOWUP_TYPES, 'Jenis follow-up')
  const note = str(req.body?.note, { field: 'Catatan follow-up', min: 3, max: 1500, required: true })
  await db.prepare('INSERT INTO followups (lead_id, type, note, created_by) VALUES (?, ?, ?, ?)').run(lead.id, type, note, req.user.name)
  await db.prepare("UPDATE leads SET updated_at = datetime('now') WHERE id = ?").run(lead.id)
  const followups = await db.prepare('SELECT * FROM followups WHERE lead_id = ? ORDER BY created_at DESC, id DESC').all(lead.id)
  ok(res, { followups, message: 'Follow-up tersimpan.' }, 201)
})

admin.get('/products', async (req, res) => {
  const search = str(req.query.search, { field: 'Pencarian', max: 80 })
  const category = str(req.query.category, { field: 'Kategori', max: 30 })
  const where = []
  const params = []
  if (search) {
    where.push('(name ILIKE ? OR sku ILIKE ? OR subcategory ILIKE ?)')
    params.push(`%${search}%`, `%${search}%`, `%${search}%`)
  }
  if (category && PRODUCT_CATEGORIES.includes(category)) { where.push('category = ?'); params.push(category) }
  const sql = `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC`
  const items = (await db.prepare(sql).all(...params)).map(mapProduct)
  ok(res, { items, total: items.length })
})

function validateProduct(body) {
  const name = str(body.name, { field: 'Nama produk', min: 3, max: 160, required: true })
  const category = oneOf(body.category, PRODUCT_CATEGORIES, 'Kategori')
  const subcategory = str(body.subcategory, { field: 'Subkategori', max: 80 }) || 'Umum'
  const shortDesc = str(body.shortDesc, { field: 'Deskripsi singkat', min: 10, max: 240, required: true })
  const description = str(body.description, { field: 'Deskripsi', max: 4000 }) || shortDesc
  const price = num(body.price, { field: 'Harga', min: 0, max: 1e14 })
  const unit = str(body.unit, { field: 'Satuan', min: 1, max: 24, required: true })
  const minOrder = num(body.minOrder, { field: 'Minimum order', min: 1, max: 100000, required: false, fallback: 1 })
  const specs = parseJsonArray(body.specs, []).map(s => {
    if (Array.isArray(s)) return [String(s[0] || '').slice(0, 60), String(s[1] || '').slice(0, 120)]
    return null
  }).filter(s => s && s[0] && s[1]).slice(0, 15)
  const imageUrl = str(body.imageUrl, { field: 'URL gambar', max: 500 })
  if (imageUrl && !/^(https?:\/\/|\/)/.test(imageUrl)) throw new HttpError(422, 'URL gambar tidak valid.')
  const bom = parseJsonArray(body.bom, []).map((item) => ({
    name: String(item?.name || '').slice(0, 120),
    qty: Math.max(0, Number(item?.qty) || 0),
    unit: String(item?.unit || 'unit').slice(0, 24),
    unitPrice: Math.max(0, Number(item?.unitPrice) || 0),
  })).filter((item) => item.name && item.qty > 0).slice(0, 60)
  const featured = body.featured ? 1 : 0
  const active = body.active === undefined ? 1 : body.active ? 1 : 0
  const sku = str(body.sku, { field: 'SKU', max: 40 }).toUpperCase() || 'SKU-' + Date.now()
  const slug = slugify(body.slug || name) || 'produk-' + Date.now()
  return { name, category, subcategory, shortDesc, description, price, unit, minOrder, specs, bom, imageUrl, featured, active, sku, slug }
}

admin.post('/products', async (req, res) => {
  const p = validateProduct(req.body || {})
  if (await db.prepare('SELECT 1 FROM products WHERE sku = ?').get(p.sku)) throw new HttpError(409, 'SKU sudah digunakan.')
  if (await db.prepare('SELECT 1 FROM products WHERE slug = ?').get(p.slug)) throw new HttpError(409, 'Slug sudah digunakan.')
  const result = await db.prepare(`INSERT INTO products
    (slug, sku, name, category, subcategory, short_desc, description, price, unit, min_order, specs, bom, image_url, featured, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    p.slug, p.sku, p.name, p.category, p.subcategory, p.shortDesc, p.description, p.price, p.unit,
    p.minOrder, JSON.stringify(p.specs), JSON.stringify(p.bom), p.imageUrl, p.featured, p.active
  )
  ok(res, { product: mapProduct(await db.prepare('SELECT * FROM products WHERE id = ?').get(Number(result.lastInsertRowid))) }, 201)
})

admin.put('/products/:id', async (req, res) => {
  const existing = await db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id)
  if (!existing) throw new HttpError(404, 'Produk tidak ditemukan.')
  const body = { ...(req.body || {}) }
  if (body.slug === undefined) body.slug = existing.slug
  const p = validateProduct(body)
  if (req.body?.bom === undefined) p.bom = parseJsonArray(existing.bom, [])
  if (await db.prepare('SELECT 1 FROM products WHERE sku = ? AND id != ?').get(p.sku, existing.id)) throw new HttpError(409, 'SKU sudah digunakan produk lain.')
  if (await db.prepare('SELECT 1 FROM products WHERE slug = ? AND id != ?').get(p.slug, existing.id)) throw new HttpError(409, 'Slug sudah digunakan produk lain.')
  await db.prepare(`UPDATE products SET slug=?, sku=?, name=?, category=?, subcategory=?, short_desc=?, description=?,
    price=?, unit=?, min_order=?, specs=?, bom=?, image_url=?, featured=?, active=?, updated_at=datetime('now') WHERE id=?`).run(
    p.slug, p.sku, p.name, p.category, p.subcategory, p.shortDesc, p.description, p.price, p.unit,
    p.minOrder, JSON.stringify(p.specs), JSON.stringify(p.bom), p.imageUrl, p.featured, p.active, existing.id
  )
  ok(res, { product: mapProduct(await db.prepare('SELECT * FROM products WHERE id = ?').get(existing.id)) })
})

admin.delete('/products/:id', async (req, res) => {
  const existing = await db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id)
  if (!existing) throw new HttpError(404, 'Produk tidak ditemukan.')
  await db.prepare('DELETE FROM products WHERE id = ?').run(existing.id)
  ok(res, { message: 'Produk dihapus. Snapshot harga pada quotation lama tetap tersimpan.' })
})

admin.get('/projects', async (req, res) => {
  const items = (await db.prepare('SELECT * FROM projects ORDER BY year DESC, id DESC').all()).map(mapProject)
  ok(res, { items, total: items.length })
})

function validateProject(body) {
  const title = str(body.title, { field: 'Judul proyek', min: 3, max: 160, required: true })
  const client = str(body.client, { field: 'Klien', max: 120 })
  const location = str(body.location, { field: 'Lokasi', min: 2, max: 120, required: true })
  const year = num(body.year, { field: 'Tahun', min: 1990, max: 2100 })
  const category = str(body.category, { field: 'Kategori', min: 2, max: 60, required: true })
  const description = str(body.description, { field: 'Deskripsi', min: 15, max: 3000, required: true })
  const scope = parseJsonArray(body.scope, []).map(s => String(s).slice(0, 120)).filter(Boolean).slice(0, 12)
  const imageUrl = str(body.imageUrl, { field: 'URL gambar', max: 500 })
  if (imageUrl && !/^(https?:\/\/|\/)/.test(imageUrl)) throw new HttpError(422, 'URL gambar tidak valid.')
  const featured = body.featured ? 1 : 0
  const slug = slugify(body.slug || title) || 'proyek-' + Date.now()
  return { title, client, location, year, category, description, scope, imageUrl, featured, slug }
}

admin.post('/projects', async (req, res) => {
  const p = validateProject(req.body || {})
  if (await db.prepare('SELECT 1 FROM projects WHERE slug = ?').get(p.slug)) throw new HttpError(409, 'Slug proyek sudah digunakan.')
  const result = await db.prepare(`INSERT INTO projects (slug, title, client, location, year, category, description, scope, image_url, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    p.slug, p.title, p.client, p.location, p.year, p.category, p.description, JSON.stringify(p.scope), p.imageUrl, p.featured
  )
  ok(res, { project: mapProject(await db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(result.lastInsertRowid))) }, 201)
})

admin.put('/projects/:id', async (req, res) => {
  const existing = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)
  if (!existing) throw new HttpError(404, 'Proyek tidak ditemukan.')
  const p = validateProject(req.body || {})
  if (await db.prepare('SELECT 1 FROM projects WHERE slug = ? AND id != ?').get(p.slug, existing.id)) throw new HttpError(409, 'Slug proyek sudah digunakan.')
  await db.prepare(`UPDATE projects SET slug=?, title=?, client=?, location=?, year=?, category=?, description=?, scope=?, image_url=?, featured=? WHERE id=?`).run(
    p.slug, p.title, p.client, p.location, p.year, p.category, p.description, JSON.stringify(p.scope), p.imageUrl, p.featured, existing.id
  )
  ok(res, { project: mapProject(await db.prepare('SELECT * FROM projects WHERE id = ?').get(existing.id)) })
})

admin.delete('/projects/:id', async (req, res) => {
  const existing = await db.prepare('SELECT id FROM projects WHERE id = ?').get(req.params.id)
  if (!existing) throw new HttpError(404, 'Proyek tidak ditemukan.')
  await db.prepare('DELETE FROM projects WHERE id = ?').run(existing.id)
  ok(res, { message: 'Proyek dihapus.' })
})

admin.get('/quotations', async (req, res) => {
  const status = str(req.query.status, { field: 'Status', max: 30 })
  const search = str(req.query.search, { field: 'Pencarian', max: 80 })
  const where = []
  const params = []
  if (status && QUOTE_STATUSES.includes(status)) { where.push('q.status = ?'); params.push(status) }
  if (search) {
    where.push('(q.number LIKE ? OR q.customer_name LIKE ? OR q.customer_email LIKE ? OR q.project_name LIKE ?)')
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`)
  }
  const sql = `SELECT q.*, l.code AS lead_code, l.status AS lead_status FROM quotations q
    LEFT JOIN leads l ON l.id = q.lead_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY q.id DESC`
  const items = await db.prepare(sql).all(...params)
  ok(res, { items, total: items.length })
})

admin.get('/quotations/:id', async (req, res) => {
  const quote = await getQuoteById(req.params.id)
  if (!quote) throw new HttpError(404, 'Quotation tidak ditemukan.')
  ok(res, { quotation: quote })
})

admin.patch('/quotations/:id', async (req, res) => {
  const quote = await db.prepare('SELECT * FROM quotations WHERE id = ?').get(req.params.id)
  if (!quote) throw new HttpError(404, 'Quotation tidak ditemukan.')
  const status = oneOf(req.body?.status, QUOTE_STATUSES, 'Status quotation')
  await db.prepare('UPDATE quotations SET status = ? WHERE id = ?').run(status, quote.id)
  if (quote.lead_id) {
    if (status === 'Accepted') {
      await db.prepare("UPDATE leads SET status = 'Deal', updated_at = datetime('now') WHERE id = ? AND status != 'Cancelled'").run(quote.lead_id)
      await addFollowup(quote.lead_id, 'Deal', `Quotation ${quote.number} diterima klien.`, req.user.name)
    } else if (status === 'Sent') {
      await db.prepare("UPDATE leads SET status = 'Quotation Sent', updated_at = datetime('now') WHERE id = ? AND status NOT IN ('Deal','Cancelled')").run(quote.lead_id)
      await addFollowup(quote.lead_id, 'Quotation', `Quotation ${quote.number} ditandai terkirim.`, req.user.name)
    } else {
      await addFollowup(quote.lead_id, 'Catatan', `Status quotation ${quote.number} diubah menjadi ${status}.`, req.user.name)
    }
  }
  ok(res, { quotation: await getQuoteById(quote.id), message: `Status quotation diubah menjadi ${status}.` })
})

admin.get('/quotations/:id/pdf', async (req, res) => {
  const quote = await getQuoteById(req.params.id)
  if (!quote) throw new HttpError(404, 'Quotation tidak ditemukan.')
  streamQuotationPdf(res, quote, quote.items)
})

app.use('/api/admin', admin)

// ---------------------------------------------------------------- CUSTOMER ACCOUNT

const account = express.Router()
account.use(requireAuth)

account.get('/summary', async (req, res) => {
  const rows = await db.prepare('SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total),0)::float8 AS value FROM quotations WHERE user_id = ? GROUP BY status').all(req.user.id)
  const total = await db.prepare('SELECT COUNT(*)::int AS count, COALESCE(SUM(total),0)::float8 AS value FROM quotations WHERE user_id = ?').get(req.user.id)
  ok(res, {
    total: total.count,
    totalValue: total.value,
    byStatus: rows,
    user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role },
  })
})

account.get('/quotations', async (req, res) => {
  const items = await db.prepare(`SELECT id, number, token, project_name, project_location, subtotal, tax_amount, total, status, valid_until, created_at
    FROM quotations WHERE user_id = ? ORDER BY id DESC`).all(req.user.id)
  ok(res, { items, total: items.length })
})

app.use('/api/account', account)

// ---------------------------------------------------------------- STATIC + ERRORS

const distDir = path.join(__dirname, '..', 'client-dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h', index: false }))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }))

app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, details: err.details })
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Format JSON tidak valid.' })
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Data terlalu besar.' })
  console.error('[API ERROR]', err)
  res.status(500).json({ error: 'Terjadi kesalahan pada server. Silakan coba lagi.' })
})

const PORT = Number(process.env.PORT) || 4000
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[SBA API] running on http://localhost:${PORT}`)
  })
}

export default app
