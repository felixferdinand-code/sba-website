import express from 'express'
import cookieParser from 'cookie-parser'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { db, ensureSchema } from './db.js'
import { seedIfEmpty } from './seed.js'
import { hashPassword, verifyPassword, randomToken } from './security.js'
import { createSession, destroySession, currentUser, requireAuth, requireAdmin, originGuard, rateLimit } from './auth.js'
import {
  HttpError, LEAD_STATUSES, QUOTE_STATUSES, PRODUCT_CATEGORIES, FOLLOWUP_TYPES,
  str, email, phone, num, oneOf, slugify, parseJsonArray,
} from './validators.js'
import { streamQuotationPdf } from './pdf.js'
import { analyzePropertyImage, normalizePrices, TAX_RATE } from './ai.js'
import { calcCustomization } from './customization.js'
import { ensureAllProjectMilestones, ensureProjectMilestones, ensureQuotationMilestones, ensureAllQuotationMilestones, MILESTONE_STATUSES } from './milestones.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Inisialisasi database dilakukan lazy saat request pertama agar kompatibel
// dengan Vercel Serverless (tidak ada top-level await yang bisa mematikan function)
// dan agar error konfigurasi bisa dikembalikan sebagai JSON yang jelas.
let initPromise = null
function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await ensureSchema()
      await seedIfEmpty()
      await ensureAllProjectMilestones()
      await ensureAllQuotationMilestones()
    })().catch((err) => {
      initPromise = null
      throw err
    })
  }
  return initPromise
}

const app = express()
app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use(express.json({ limit: '12mb' }))
app.use(cookieParser())
app.use(originGuard)

app.use('/api', async (req, res, next) => {
  try {
    await ensureInitialized()
    next()
  } catch (err) {
    next(err)
  }
})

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

function parseJsonObject(value) {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value || '{}') : value
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function mapProduct(p) {
  if (!p) return null
  const { productPrice, servicePrice, totalPrice } = normalizePrices(p)
  const customConfig = parseJsonObject(p.custom_config)
  return {
    ...p,
    price: totalPrice,
    product_price: productPrice,
    service_price: servicePrice,
    custom_config: customConfig,
    customizable: !!customConfig.enabled,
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

async function getQuoteById(id) {
  const quote = await db.prepare('SELECT * FROM quotations WHERE id = ?').get(id)
  if (!quote) return null
  quote.items = (await db.prepare('SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY id').all(quote.id))
    .map((it) => ({ ...it, customization: it.customization ? parseJsonObject(it.customization) : null }))
  const lead = quote.lead_id ? await db.prepare('SELECT id, code, name, status FROM leads WHERE id = ?').get(quote.lead_id) : null
  quote.lead = lead || null
  try { quote.ai_analysis = quote.ai_analysis ? JSON.parse(quote.ai_analysis) : null } catch { quote.ai_analysis = null }
  delete quote.token
  return quote
}

const ACTIVE_LEAD_STATUSES = ['New Lead', 'Contacted', 'Quotation Sent']

async function computePipeline() {
  const openQuotes = await db.prepare(`SELECT q.id, q.number, q.customer_name, q.customer_company, q.project_name,
      q.project_location, q.total, q.subtotal, q.status, q.lead_id, q.created_at
    FROM quotations q WHERE q.status IN ('Draft','Sent') ORDER BY q.total DESC, q.id DESC`).all()
  const activeLeads = await db.prepare(`SELECT l.id, l.code, l.name, l.company, l.phone, l.email, l.status, l.budget,
      l.product_interest, l.created_at,
      EXISTS (SELECT 1 FROM quotations q WHERE q.lead_id = l.id AND q.status IN ('Draft','Sent')) AS has_open_quote
    FROM leads l WHERE l.status IN (?, ?, ?) ORDER BY l.budget DESC, l.id DESC`).all(...ACTIVE_LEAD_STATUSES)

  const quoteItems = openQuotes.map((q) => ({
    type: 'quotation', id: q.id, reference: q.number, name: q.customer_name, company: q.customer_company || '',
    project: q.project_name || q.project_location || '', status: q.status, value: Number(q.total) || 0,
  }))
  const leadItems = activeLeads.filter((l) => !l.has_open_quote).map((l) => ({
    type: 'lead', id: l.id, reference: l.code, name: l.name, company: l.company || '',
    project: l.product_interest || '', status: l.status, value: Number(l.budget) || 0,
  }))
  const items = [...quoteItems, ...leadItems]
  const openQuotationsValue = quoteItems.reduce((s, i) => s + i.value, 0)
  const activeLeadsValue = leadItems.reduce((s, i) => s + i.value, 0)
  const byStage = {}
  for (const status of ACTIVE_LEAD_STATUSES) byStage[status] = { count: 0, value: 0 }
  for (const q of openQuotes) {
    const status = 'Quotation Sent'
    byStage[status].count += 1
    byStage[status].value += Number(q.total) || 0
  }
  for (const l of leadItems) {
    if (!byStage[l.status]) byStage[l.status] = { count: 0, value: 0 }
    byStage[l.status].count += 1
    byStage[l.status].value += l.value
  }
  return {
    total: openQuotationsValue + activeLeadsValue,
    openQuotationsValue,
    activeLeadsValue,
    openQuotationCount: quoteItems.length,
    activeLeadCount: leadItems.length,
    byStage,
    items,
    definition: 'Nilai quotation aktif (Draft/Sent) + estimasi anggaran lead aktif (New Lead/Contacted/Quotation Sent) yang belum memiliki quotation aktif. Tidak terjadi perhitungan ganda.',
  }
}

async function computeMilestoneSummary() {
  const rows = await db.prepare(`SELECT m.*, p.title AS project_title, p.category AS project_category, p.year AS project_year
    FROM project_milestones m JOIN projects p ON p.id = m.project_id ORDER BY m.project_id, m.seq`).all()
  const projects = await db.prepare('SELECT id, title, category, year FROM projects ORDER BY year DESC, id DESC').all()
  const byProject = projects.map((p) => {
    const milestones = rows.filter((m) => m.project_id === p.id)
    const totalWeight = milestones.reduce((s, m) => s + (Number(m.weight) || 0), 0) || 100
    const progress = Math.round(milestones.reduce((s, m) => s + (Number(m.weight) || 0) * (Number(m.progress) || 0), 0) / totalWeight)
    const counts = Object.fromEntries(MILESTONE_STATUSES.map((s) => [s, 0]))
    for (const m of milestones) counts[m.status] = (counts[m.status] || 0) + 1
    let status = 'Not Started'
    if (progress >= 100) status = 'Completed'
    else if (progress > 0) status = 'In Progress'
    if (milestones.some((m) => m.status === 'Delayed')) status = 'Delayed'
    return { ...p, milestones, progress, status, byStatus: counts, milestoneCount: milestones.length }
  })
  const avgProgress = byProject.length
    ? Math.round(byProject.reduce((s, p) => s + p.progress, 0) / byProject.length)
    : 0
  const counts = Object.fromEntries(MILESTONE_STATUSES.map((s) => [s, 0]))
  for (const m of rows) counts[m.status] = (counts[m.status] || 0) + 1
  return {
    projects: byProject,
    summary: {
      totalProjects: byProject.length,
      totalMilestones: rows.length,
      avgProgress,
      completedMilestones: counts.Completed,
      inProgressMilestones: counts['In Progress'],
      delayedMilestones: counts.Delayed,
      notStartedMilestones: counts['Not Started'],
      projectsByStatus: {
        Completed: byProject.filter((p) => p.status === 'Completed').length,
        'In Progress': byProject.filter((p) => p.status === 'In Progress').length,
        Delayed: byProject.filter((p) => p.status === 'Delayed').length,
        'Not Started': byProject.filter((p) => p.status === 'Not Started').length,
      },
    },
  }
}

async function computeOrderMilestoneSummary(userId = null) {
  const userFilter = userId ? 'AND q.user_id = ?' : ''
  const userParams = userId ? [userId] : []
  const quotes = await db.prepare(`SELECT q.id, q.number, q.customer_name, q.customer_email, q.customer_phone,
      q.project_name, q.project_location, q.subtotal, q.tax_amount, q.total, q.status, q.user_id, q.created_at,
      u.name AS user_name
    FROM quotations q LEFT JOIN users u ON u.id = q.user_id
    WHERE q.status = 'Accepted' ${userFilter} ORDER BY q.id DESC`).all(...userParams)
  const rows = await db.prepare(`SELECT m.*, q.user_id FROM quotation_milestones m
    JOIN quotations q ON q.id = m.quotation_id
    WHERE q.status = 'Accepted' ${userFilter} ORDER BY m.quotation_id, m.seq`).all(...userParams)
  const orders = quotes.map((q) => {
    const milestones = rows.filter((m) => m.quotation_id === q.id)
    const totalWeight = milestones.reduce((s, m) => s + (Number(m.weight) || 0), 0) || 100
    const progress = Math.round(milestones.reduce((s, m) => s + (Number(m.weight) || 0) * (Number(m.progress) || 0), 0) / totalWeight)
    const counts = Object.fromEntries(MILESTONE_STATUSES.map((s) => [s, 0]))
    for (const m of milestones) counts[m.status] = (counts[m.status] || 0) + 1
    let status = 'Not Started'
    if (progress >= 100) status = 'Completed'
    else if (progress > 0) status = 'In Progress'
    if (milestones.some((m) => m.status === 'Delayed')) status = 'Delayed'
    return { ...q, milestones, progress, status, byStatus: counts, milestoneCount: milestones.length }
  })
  const avgProgress = orders.length
    ? Math.round(orders.reduce((s, o) => s + o.progress, 0) / orders.length)
    : 0
  const counts = Object.fromEntries(MILESTONE_STATUSES.map((s) => [s, 0]))
  for (const m of rows) counts[m.status] = (counts[m.status] || 0) + 1
  return {
    orders,
    summary: {
      totalOrders: orders.length,
      totalMilestones: rows.length,
      avgProgress,
      completedMilestones: counts.Completed,
      inProgressMilestones: counts['In Progress'],
      delayedMilestones: counts.Delayed,
      notStartedMilestones: counts['Not Started'],
      ordersByStatus: {
        Completed: orders.filter((o) => o.status === 'Completed').length,
        'In Progress': orders.filter((o) => o.status === 'In Progress').length,
        Delayed: orders.filter((o) => o.status === 'Delayed').length,
        'Not Started': orders.filter((o) => o.status === 'Not Started').length,
      },
    },
  }
}

async function applyMilestoneUpdate(table, parentCol, milestoneId, body) {
  const milestone = await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(milestoneId)
  if (!milestone) throw new HttpError(404, 'Milestone tidak ditemukan.')
  let status = body.status !== undefined ? oneOf(body.status, MILESTONE_STATUSES, 'Status milestone') : milestone.status
  let progress = body.progress !== undefined
    ? num(body.progress, { field: 'Progress', min: 0, max: 100 })
    : Number(milestone.progress) || 0
  if (status === 'Completed') progress = 100
  if (status === 'Not Started') progress = 0
  if (progress === 100 && status !== 'Completed') status = 'Completed'
  if (progress > 0 && status === 'Not Started') status = 'In Progress'
  if (status === 'In Progress' && progress === 0 && body.progress === undefined) progress = 1

  if (status === 'In Progress' || status === 'Completed' || progress > 0) {
    if (milestone.seq > 1) {
      const prev = await db.prepare(`SELECT * FROM ${table} WHERE ${parentCol} = ? AND seq = ?`).get(milestone[parentCol], milestone.seq - 1)
      if (prev && prev.status !== 'Completed') {
        throw new HttpError(409, `Milestone sebelumnya "${prev.name}" harus berstatus Completed terlebih dahulu.`)
      }
    }
  }
  if (status === 'Not Started' || progress === 0) {
    const next = await db.prepare(`SELECT * FROM ${table} WHERE ${parentCol} = ? AND seq = ?`).get(milestone[parentCol], milestone.seq + 1)
    if (next && (Number(next.progress) > 0 || next.status !== 'Not Started')) {
      throw new HttpError(409, `Milestone berikutnya "${next.name}" sudah berjalan. Kembalikan milestone berikutnya ke Not Started terlebih dahulu.`)
    }
  }

  const actualStart = progress > 0 || status === 'In Progress' || status === 'Completed'
    ? (milestone.actual_start || new Date().toISOString().slice(0, 10))
    : null
  const actualEnd = status === 'Completed'
    ? (milestone.actual_end || new Date().toISOString().slice(0, 10))
    : null
  const notes = body.notes !== undefined ? str(body.notes, { field: 'Catatan milestone', max: 1000 }) : milestone.notes
  await db.prepare(`UPDATE ${table}
    SET status = ?, progress = ?, actual_start = ?, actual_end = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?`).run(status, Math.round(progress * 100) / 100, actualStart, actualEnd, notes, milestone.id)
  return await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(milestone.id)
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

app.post('/api/estimator/ai-analyze', rateLimit({ windowMs: 60 * 60 * 1000, max: 30, key: 'ai' }), requireAuth, async (req, res) => {
  const result = await analyzePropertyImage(req.body || {})
  ok(res, result)
})

app.post('/api/quotations', rateLimit({ windowMs: 60 * 60 * 1000, max: 15, key: 'quote' }), requireAuth, async (req, res) => {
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
    const prices = normalizePrices(product)
    const customConfig = parseJsonObject(product.custom_config)
    let productPrice = prices.productPrice
    let customization = null
    if (customConfig.enabled) {
      customization = calcCustomization(customConfig, raw.customization && typeof raw.customization === 'object' ? raw.customization : {})
      productPrice = customization.total
    }
    products.push({ product, qty, productPrice, servicePrice: prices.servicePrice, customization })
  }

  const defaultProductSubtotal = Math.round(products.reduce((s, it) => s + it.productPrice * it.qty, 0))
  const defaultServiceSubtotal = Math.round(products.reduce((s, it) => s + it.servicePrice * it.qty, 0))
  let productSubtotal = defaultProductSubtotal
  let serviceSubtotal = defaultServiceSubtotal
  if (body.customProductTotal !== undefined && body.customProductTotal !== null && body.customProductTotal !== '') {
    productSubtotal = Math.round(num(body.customProductTotal, { field: 'Penyesuaian harga produk', min: 0, max: 1e15 }))
  }
  if (body.customServiceTotal !== undefined && body.customServiceTotal !== null && body.customServiceTotal !== '') {
    serviceSubtotal = Math.round(num(body.customServiceTotal, { field: 'Penyesuaian harga jasa', min: 0, max: 1e15 }))
  }
  const subtotal = productSubtotal + serviceSubtotal
  const discount = 0
  const discountPercent = 0
  const taxRate = TAX_RATE
  const taxAmount = Math.round(subtotal * taxRate / 100)
  const total = subtotal + taxAmount

  const number = await nextQuoteNumber()
  const token = randomToken(24)
  const validUntil = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  const interest = products.slice(0, 2).map(p => p.product.name).join(', ') + (products.length > 2 ? ` +${products.length - 2} lainnya` : '')
  const leadMessage = `Permintaan quotation ${number} untuk proyek "${projectName}". Item: ${products.map(p => `${p.product.name} (${p.qty} ${p.product.unit})`).join(', ')}.`
  const code = await nextLeadCode()
  const aiAnalysis = body.aiAnalysis && typeof body.aiAnalysis === 'object'
    ? JSON.stringify(body.aiAnalysis).slice(0, 20000)
    : ''

  const leadRes = await db.prepare(`INSERT INTO leads
    (code, name, email, phone, company, message, source, status, product_interest, budget)
    VALUES (?, ?, ?, ?, ?, ?, 'Estimator RAB', 'Quotation Sent', ?, ?)`).run(
    code, customerName, customerEmail, customerPhone, customerCompany, leadMessage, interest.slice(0, 160), total
  )
  const leadId = Number(leadRes.lastInsertRowid)

  const quoteRes = await db.prepare(`INSERT INTO quotations
    (number, token, lead_id, user_id, customer_name, customer_email, customer_phone, customer_company,
     project_name, project_location, notes, subtotal, product_subtotal, service_subtotal,
     default_product_subtotal, default_service_subtotal,
     discount, discount_percent, tax_rate, tax_amount, total, ai_analysis, status, valid_until)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sent', ?)`).run(
    number, token, leadId, req.user.id, customerName, customerEmail, customerPhone, customerCompany,
    projectName, projectLocation, notes, subtotal, productSubtotal, serviceSubtotal,
    defaultProductSubtotal, defaultServiceSubtotal,
    discount, discountPercent, taxRate, taxAmount, total, aiAnalysis, validUntil
  )
  const quoteId = Number(quoteRes.lastInsertRowid)

  // Alokasikan penyesuaian harga proporsional ke tiap baris agar snapshot item
  // dan laporan penjualan tetap konsisten dengan subtotal quotation.
  const allocate = (items, key, defaultTotal, finalTotal) => {
    if (items.length === 0) return
    const factor = defaultTotal > 0 ? finalTotal / defaultTotal : 0
    let allocated = 0
    items.forEach((it, idx) => {
      if (idx === items.length - 1) it[key] = Math.max(0, Math.round(finalTotal) - allocated)
      else {
        it[key] = Math.round(it[key] * factor)
        allocated += it[key]
      }
    })
  }
  const rows = products.map(({ product, qty, productPrice, servicePrice, customization }) => ({
    product, qty, productPrice, servicePrice, customization,
    productTotal: Math.round(productPrice * qty),
    serviceTotal: Math.round(servicePrice * qty),
  }))
  allocate(rows, 'productTotal', defaultProductSubtotal, productSubtotal)
  allocate(rows, 'serviceTotal', defaultServiceSubtotal, serviceSubtotal)
  for (const it of rows) it.lineTotal = it.productTotal + it.serviceTotal

  const insItem = db.prepare(`INSERT INTO quotation_items
    (quotation_id, product_id, name, sku, category, unit, price, product_price, service_price, qty, product_total, service_total, customization, line_total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  for (const it of rows) {
    await insItem.run(quoteId, it.product.id, it.product.name, it.product.sku, it.product.category, it.product.unit,
      it.productPrice + it.servicePrice, it.productPrice, it.servicePrice, it.qty, it.productTotal, it.serviceTotal,
      it.customization ? JSON.stringify(it.customization) : '', it.lineTotal)
  }
  const adjustmentNote = (productSubtotal !== defaultProductSubtotal || serviceSubtotal !== defaultServiceSubtotal)
    ? ` Penyesuaian harga: produk ${defaultProductSubtotal.toLocaleString('id-ID')} → ${productSubtotal.toLocaleString('id-ID')}, jasa ${defaultServiceSubtotal.toLocaleString('id-ID')} → ${serviceSubtotal.toLocaleString('id-ID')}.`
    : ''
  const aiNote = body.aiAnalysis?.mode === 'ai' ? ' RAB disusun dengan analisis gambar AI.' : body.aiAnalysis?.mode === 'simulation' ? ' RAB disusun dengan simulasi template (AI belum terhubung).' : ''
  await addFollowup(leadId, 'Quotation', `Quotation ${number} dibuat otomatis dari Estimator RAB. Total ${total.toLocaleString('id-ID')}.${adjustmentNote}${aiNote}`, 'Sistem')

  const quote = await getQuoteById(quoteId)
  ok(res, { quotation: quote, leadCode: code }, 201)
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
  const pipeline = await computePipeline()
  const pipelineValue = pipeline.total
  const acceptedValue = (await db.prepare("SELECT COALESCE(SUM(total),0)::float8 AS v FROM quotations WHERE status = 'Accepted'").get()).v
  const dealWithoutAccepted = (await db.prepare(`SELECT COALESCE(SUM(l.budget),0)::float8 AS v FROM leads l
    WHERE l.status = 'Deal' AND NOT EXISTS (SELECT 1 FROM quotations q WHERE q.lead_id = l.id AND q.status = 'Accepted')`).get()).v
  const wonValue = acceptedValue + dealWithoutAccepted
  const milestone = await computeMilestoneSummary()
  const orderMilestone = await computeOrderMilestoneSummary()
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
    leads: { total: totalLeads, byStatus: counts, newThisMonth, pipelineValue, pipeline, wonValue },
    quotations: { total: quotationTotal, byStatus: quotationCounts },
    catalog: { products: productCount, projects: projectCount },
    milestones: milestone.summary,
    orderMilestones: orderMilestone.summary,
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
  lead.quotations = await db.prepare('SELECT id, number, total, status, created_at, project_name FROM quotations WHERE lead_id = ? ORDER BY id DESC').all(lead.id)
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

admin.get('/reports/pipeline', async (req, res) => {
  const pipeline = await computePipeline()
  ok(res, { pipeline })
})

admin.get('/reports/sales', async (req, res) => {
  const start = str(req.query.start, { field: 'Tanggal mulai', max: 10 })
  const end = str(req.query.end, { field: 'Tanggal akhir', max: 10 })
  const category = str(req.query.category, { field: 'Kategori', max: 30 })
  const dateRe = /^\d{4}-\d{2}-\d{2}$/
  const isValidDate = (value) => {
    if (!dateRe.test(value)) return false
    const parsed = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
  }
  if (start && !isValidDate(start)) throw new HttpError(422, 'Tanggal mulai tidak valid (format YYYY-MM-DD).')
  if (end && !isValidDate(end)) throw new HttpError(422, 'Tanggal akhir tidak valid (format YYYY-MM-DD).')
  if (start && end && start > end) throw new HttpError(422, 'Tanggal mulai tidak boleh setelah tanggal akhir.')
  if (category && !PRODUCT_CATEGORIES.includes(category)) throw new HttpError(422, 'Kategori tidak valid.')
  const tzRaw = req.query.tzOffset !== undefined ? Number(req.query.tzOffset) : 0
  const tzOffset = Number.isFinite(tzRaw) ? Math.max(-840, Math.min(840, tzRaw)) : 0
  const toUtcIso = (dateStr, addDay = 0) => new Date(Date.parse(`${dateStr}T00:00:00Z`) + tzOffset * 60000 + addDay * 86400000).toISOString()

  const where = ["q.status = 'Accepted'"]
  const params = []
  if (start) { where.push('q.created_at >= ?::timestamptz'); params.push(toUtcIso(start)) }
  if (end) { where.push('q.created_at < ?::timestamptz'); params.push(toUtcIso(end, 1)) }
  if (category) { where.push('qi.category = ?'); params.push(category) }
  const whereSql = 'WHERE ' + where.join(' AND ')

  const rows = await db.prepare(`SELECT qi.product_id, qi.name, qi.sku, qi.category, qi.unit,
      COALESCE(SUM(qi.qty), 0)::float8 AS qty_sold,
      COALESCE(SUM(qi.line_total), 0)::float8 AS total_sales,
      COUNT(DISTINCT q.id)::int AS transactions,
      (CASE WHEN SUM(qi.qty) > 0 THEN SUM(qi.line_total) / SUM(qi.qty) ELSE 0 END)::float8 AS avg_unit_price
    FROM quotations q JOIN quotation_items qi ON qi.quotation_id = q.id
    ${whereSql}
    GROUP BY qi.product_id, qi.name, qi.sku, qi.category, qi.unit
    ORDER BY total_sales DESC, qty_sold DESC, qi.name ASC`).all(...params)

  const summaryWhere = ["q.status = 'Accepted'"]
  const summaryParams = []
  if (start) { summaryWhere.push('q.created_at >= ?::timestamptz'); summaryParams.push(toUtcIso(start)) }
  if (end) { summaryWhere.push('q.created_at < ?::timestamptz'); summaryParams.push(toUtcIso(end, 1)) }
  const summaryRow = await db.prepare(`SELECT COUNT(DISTINCT q.id)::int AS transactions,
      COALESCE(SUM(q.total), 0)::float8 AS quotation_total,
      COALESCE(SUM(q.subtotal), 0)::float8 AS subtotal_total
    FROM quotations q WHERE ${summaryWhere.join(' AND ')}`).get(...summaryParams)

  const items = rows.map((row, index) => ({ ...row, rank: index + 1 }))
  const totalRevenue = rows.reduce((s, r) => s + (Number(r.total_sales) || 0), 0)
  const totalUnits = rows.reduce((s, r) => s + (Number(r.qty_sold) || 0), 0)
  const transactions = summaryRow?.transactions || 0
  const topProduct = items[0] || null
  const byCategory = {}
  for (const r of rows) {
    const key = r.category || 'material'
    if (!byCategory[key]) byCategory[key] = { category: key, qty: 0, total: 0, products: 0 }
    byCategory[key].qty += Number(r.qty_sold) || 0
    byCategory[key].total += Number(r.total_sales) || 0
    byCategory[key].products += 1
  }
  ok(res, {
    items,
    total: items.length,
    summary: {
      totalRevenue,
      totalUnits,
      transactions,
      productsSold: items.length,
      topProduct,
      avgTransaction: transactions > 0 ? totalRevenue / transactions : 0,
      subtotalTotal: Number(summaryRow?.subtotal_total) || 0,
    },
    byCategory: Object.values(byCategory),
    filters: { start: start || null, end: end || null, category: category || null },
    period: {
      start: start || null,
      end: end || null,
      label: start && end ? `${start} s.d. ${end}` : start ? `Sejak ${start}` : end ? `Hingga ${end}` : 'Semua periode',
    },
    criteria: 'Transaksi penjualan aktual = quotation berstatus Accepted (disetujui klien).',
  })
})

admin.get('/milestones', async (req, res) => {
  const projectId = req.query.projectId ? num(req.query.projectId, { field: 'ID proyek', min: 1 }) : null
  const data = await computeMilestoneSummary()
  if (projectId) {
    const project = data.projects.find((p) => p.id === projectId)
    if (!project) throw new HttpError(404, 'Proyek tidak ditemukan.')
    return ok(res, { project, summary: data.summary })
  }
  ok(res, data)
})

admin.patch('/milestones/:id', async (req, res) => {
  const updatedRaw = await applyMilestoneUpdate('project_milestones', 'project_id', req.params.id, req.body || {})
  const data = await computeMilestoneSummary()
  const project = data.projects.find((p) => p.id === updatedRaw.project_id)
  const updated = project?.milestones.find((m) => m.id === updatedRaw.id) || null
  ok(res, { milestone: updated, project, summary: data.summary, message: `Progress "${updatedRaw.name}" diperbarui menjadi ${updatedRaw.progress}% (${updatedRaw.status}).` })
})

admin.get('/order-milestones', async (req, res) => {
  const data = await computeOrderMilestoneSummary()
  ok(res, data)
})

admin.patch('/quotation-milestones/:id', async (req, res) => {
  const updatedRaw = await applyMilestoneUpdate('quotation_milestones', 'quotation_id', req.params.id, req.body || {})
  const data = await computeOrderMilestoneSummary()
  const order = data.orders.find((o) => o.id === updatedRaw.quotation_id)
  const updated = order?.milestones.find((m) => m.id === updatedRaw.id) || null
  ok(res, { milestone: updated, order, summary: data.summary, message: `Progress "${updatedRaw.name}" diperbarui menjadi ${updatedRaw.progress}% (${updatedRaw.status}).` })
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
  let productPrice
  let servicePrice
  if (body.productPrice !== undefined || body.servicePrice !== undefined) {
    productPrice = num(body.productPrice, { field: 'Harga produk', min: 0, max: 1e14, required: false, fallback: 0 })
    servicePrice = num(body.servicePrice, { field: 'Harga jasa', min: 0, max: 1e14, required: false, fallback: 0 })
  } else {
    const legacyPrice = num(body.price, { field: 'Harga', min: 0, max: 1e14 })
    productPrice = category === 'jasa' ? 0 : legacyPrice
    servicePrice = category === 'jasa' ? legacyPrice : 0
  }
  const price = productPrice + servicePrice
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
  return { name, category, subcategory, shortDesc, description, price, productPrice, servicePrice, unit, minOrder, specs, bom, imageUrl, featured, active, sku, slug }
}

admin.post('/products', async (req, res) => {
  const p = validateProduct(req.body || {})
  if (await db.prepare('SELECT 1 FROM products WHERE sku = ?').get(p.sku)) throw new HttpError(409, 'SKU sudah digunakan.')
  if (await db.prepare('SELECT 1 FROM products WHERE slug = ?').get(p.slug)) throw new HttpError(409, 'Slug sudah digunakan.')
  const customConfig = req.body?.customConfig && typeof req.body.customConfig === 'object' ? JSON.stringify(req.body.customConfig) : '{}'
  const result = await db.prepare(`INSERT INTO products
    (slug, sku, name, category, subcategory, short_desc, description, price, product_price, service_price, unit, min_order, specs, bom, custom_config, image_url, featured, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    p.slug, p.sku, p.name, p.category, p.subcategory, p.shortDesc, p.description, p.price, p.productPrice, p.servicePrice, p.unit,
    p.minOrder, JSON.stringify(p.specs), JSON.stringify(p.bom), customConfig, p.imageUrl, p.featured, p.active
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
  const customConfig = req.body?.customConfig && typeof req.body.customConfig === 'object' ? JSON.stringify(req.body.customConfig) : existing.custom_config
  if (await db.prepare('SELECT 1 FROM products WHERE sku = ? AND id != ?').get(p.sku, existing.id)) throw new HttpError(409, 'SKU sudah digunakan produk lain.')
  if (await db.prepare('SELECT 1 FROM products WHERE slug = ? AND id != ?').get(p.slug, existing.id)) throw new HttpError(409, 'Slug sudah digunakan produk lain.')
  await db.prepare(`UPDATE products SET slug=?, sku=?, name=?, category=?, subcategory=?, short_desc=?, description=?,
    price=?, product_price=?, service_price=?, unit=?, min_order=?, specs=?, bom=?, custom_config=?, image_url=?, featured=?, active=?, updated_at=datetime('now') WHERE id=?`).run(
    p.slug, p.sku, p.name, p.category, p.subcategory, p.shortDesc, p.description, p.price, p.productPrice, p.servicePrice, p.unit,
    p.minOrder, JSON.stringify(p.specs), JSON.stringify(p.bom), customConfig || '{}', p.imageUrl, p.featured, p.active, existing.id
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
  const projectId = Number(result.lastInsertRowid)
  await ensureProjectMilestones({ id: projectId, category: p.category, year: p.year })
  ok(res, { project: mapProject(await db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId)) }, 201)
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
  if (status === 'Accepted') await ensureQuotationMilestones(quote.id)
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
  const items = await db.prepare(`SELECT id, number, project_name, project_location, subtotal, product_subtotal, service_subtotal,
      tax_amount, total, status, valid_until, created_at
    FROM quotations WHERE user_id = ? ORDER BY id DESC`).all(req.user.id)
  ok(res, { items, total: items.length })
})

account.get('/progress', async (req, res) => {
  const data = await computeOrderMilestoneSummary(req.user.id)
  const priority = { 'In Progress': 0, Delayed: 1, 'Not Started': 2, Completed: 3 }
  const orders = [...data.orders]
    .sort((a, b) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9) || b.progress - a.progress || b.id - a.id)
    .map((o) => ({
      id: o.id,
      number: o.number,
      title: o.project_name || `Pesanan ${o.number}`,
      location: o.project_location || '',
      total: o.total,
      created_at: o.created_at,
      progress: o.progress,
      status: o.status,
      byStatus: o.byStatus,
      milestoneCount: o.milestoneCount,
      milestones: o.milestones.map((m) => ({
        id: m.id, seq: m.seq, name: m.name, description: m.description, weight: m.weight,
        status: m.status, progress: m.progress,
        planned_start: m.planned_start, planned_end: m.planned_end,
        actual_start: m.actual_start, actual_end: m.actual_end,
      })),
    }))
  ok(res, { summary: data.summary, orders })
})

account.get('/quotations/:id', async (req, res) => {
  const quote = await getQuoteById(req.params.id)
  if (!quote) throw new HttpError(404, 'Quotation tidak ditemukan.')
  if (quote.user_id !== req.user.id && req.user.role !== 'admin') throw new HttpError(403, 'Anda tidak memiliki akses ke quotation ini.')
  ok(res, { quotation: quote })
})

account.get('/quotations/:id/pdf', async (req, res) => {
  const quote = await getQuoteById(req.params.id)
  if (!quote) throw new HttpError(404, 'Quotation tidak ditemukan.')
  if (quote.user_id !== req.user.id && req.user.role !== 'admin') throw new HttpError(403, 'Anda tidak memiliki akses ke quotation ini.')
  streamQuotationPdf(res, quote, quote.items)
})

app.use('/api/account', account)

// Express 4 does not forward rejected promises from async handlers to the error
// middleware, which would crash Node on an unhandled rejection. Wrap them.
function wrapAsyncHandler(fn) {
  if (fn._asyncWrapped) return fn
  const wrapped = (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
  wrapped._asyncWrapped = true
  return wrapped
}

function wrapAsyncRouter(router) {
  if (!router || !Array.isArray(router.stack)) return
  for (const layer of router.stack) {
    if (layer.route) {
      for (const routeLayer of layer.route.stack) {
        if (typeof routeLayer.handle === 'function' && routeLayer.handle.constructor.name === 'AsyncFunction') {
          routeLayer.handle = wrapAsyncHandler(routeLayer.handle)
        }
      }
    } else if (typeof layer.handle === 'function' && Array.isArray(layer.handle.stack)) {
      wrapAsyncRouter(layer.handle)
    }
  }
}

wrapAsyncRouter(app._router)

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
  if (err?.code === 'DB_CONFIG') {
    console.error('[DB CONFIG]', err.message)
    return res.status(503).json({ error: 'Database belum dikonfigurasi di server. Atur environment variable Supabase (SUPABASE_DB_URL) di Vercel.' })
  }
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Format JSON tidak valid.' })
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Data terlalu besar.' })
  if (err?.status >= 400 && err?.status < 600 && err?.message) return res.status(err.status).json({ error: err.message })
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
