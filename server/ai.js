import { db } from './db.js'

const TAX_RATE = 11
const MAX_IMAGE_CHARS = 12 * 1024 * 1024

export function getAiConfig() {
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || ''
  const baseUrl = (process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '')
  const model = process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini'
  return { configured: !!apiKey, apiKey, baseUrl, model }
}

function normalizePrices(product) {
  let productPrice = Number(product.product_price) || 0
  let servicePrice = Number(product.service_price) || 0
  const price = Number(product.price) || 0
  if (productPrice === 0 && servicePrice === 0 && price > 0) {
    if (product.category === 'jasa') servicePrice = price
    else productPrice = price
  }
  return { productPrice, servicePrice, totalPrice: productPrice + servicePrice }
}

async function loadCatalog() {
  return (await db.prepare('SELECT id, sku, slug, name, category, subcategory, unit, image_url, price, product_price, service_price, min_order FROM products WHERE active = 1 ORDER BY category, id').all())
    .map((p) => ({ ...p, ...normalizePrices(p) }))
}

function buildItemsFromCatalog(catalog, rawItems) {
  const bySku = new Map(catalog.map((p) => [p.sku.toUpperCase(), p]))
  const items = []
  const seen = new Set()
  for (const raw of rawItems) {
    const sku = String(raw?.sku || '').trim().toUpperCase()
    const product = bySku.get(sku)
    if (!product || seen.has(sku)) continue
    const minOrder = Math.max(1, Number(product.min_order) || 1)
    const qtyRaw = Number(raw.qty)
    if (!Number.isFinite(qtyRaw) || qtyRaw <= 0) continue
    const qty = Math.max(minOrder, Math.round(qtyRaw * 100) / 100)
    seen.add(sku)
    const { productPrice, servicePrice, totalPrice } = product
    const productTotal = Math.round(productPrice * qty)
    const serviceTotal = Math.round(servicePrice * qty)
    items.push({
      productId: product.id,
      sku: product.sku,
      slug: product.slug,
      name: product.name,
      category: product.category,
      unit: product.unit,
      image_url: product.image_url,
      minOrder,
      qty,
      price: totalPrice,
      productPrice,
      servicePrice,
      productTotal,
      serviceTotal,
      lineTotal: productTotal + serviceTotal,
      reason: String(raw.reason || '').slice(0, 240),
      confidence: clamp01(raw.confidence),
    })
  }
  return items
}

function clamp01(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(1, n))
}

function summarize(items, analysis, mode, catalogInfo, areaM2) {
  const defaultProductSubtotal = items.reduce((s, i) => s + i.productTotal, 0)
  const defaultServiceSubtotal = items.reduce((s, i) => s + i.serviceTotal, 0)
  const subtotal = defaultProductSubtotal + defaultServiceSubtotal
  const taxAmount = Math.round(subtotal * TAX_RATE / 100)
  const total = subtotal + taxAmount
  const area = Number(areaM2) > 0 ? Number(areaM2) : null
  return {
    mode,
    aiConfigured: catalogInfo.configured,
    provider: catalogInfo.provider,
    items,
    analysis,
    summary: {
      defaultProductSubtotal,
      defaultServiceSubtotal,
      subtotal,
      taxRate: TAX_RATE,
      taxAmount,
      total,
      areaM2: area,
      productPerM2: area ? Math.round(defaultProductSubtotal / area) : null,
      servicePerM2: area ? Math.round(defaultServiceSubtotal / area) : null,
      itemCount: items.length,
    },
  }
}

function simulationElements(area, projectType) {
  return [
    { name: 'Pekerjaan persiapan & pembersihan lahan', category: 'persiapan', volume: area, unit: 'm²', confidence: 0, basis: 'rasio template per m²' },
    { name: 'Pondasi & struktur beton (semen, besi, mortar)', category: 'struktur', volume: area, unit: 'm²', confidence: 0, basis: 'rasio template per m²' },
    { name: 'Dinding bata ringan & plesteran', category: 'dinding', volume: area, unit: 'm²', confidence: 0, basis: 'rasio template per m²' },
    { name: 'Lantai keramik & pengecatan', category: 'finishing', volume: area, unit: 'm²', confidence: 0, basis: 'rasio template per m²' },
    { name: 'Instalasi plumbing', category: 'plumbing', volume: area, unit: 'm²', confidence: 0, basis: 'rasio template per m²' },
    { name: 'Desain arsitektur & engineering', category: 'jasa', volume: area, unit: 'm²', confidence: 0, basis: 'luas bangunan' },
    { name: 'Jasa konstruksi', category: 'jasa', volume: area, unit: 'm²', confidence: 0, basis: 'luas bangunan' },
  ]
}

async function runSimulation({ areaM2, projectType, catalog, config }) {
  const area = Number(areaM2) > 0 ? Math.max(1, Math.min(1000000, Number(areaM2))) : 36
  const rawItems = [
    { sku: 'MAT-SMN-50', qty: Math.ceil(area * 0.55), reason: 'Kebutuhan semen struktur & pasangan (estimasi template 0,55 sak/m²)', confidence: 0 },
    { sku: 'MAT-BSI-10', qty: Math.ceil(area * 0.9), reason: 'Tulangan beton struktur (estimasi template 0,9 batang/m²)', confidence: 0 },
    { sku: 'MAT-BTK-60', qty: Math.ceil(area * 8.5), reason: 'Dinding bata ringan (estimasi template 8,5 pcs/m²)', confidence: 0 },
    { sku: 'MAT-KRM-40', qty: Math.ceil(area * 1.05), reason: 'Keramik lantai termasuk waste 5% (1,05 m²/m²)', confidence: 0 },
    { sku: 'MAT-CAT-25', qty: Math.ceil(area * 0.045), reason: 'Cat interior & eksterior (estimasi template 0,045 pail/m²)', confidence: 0 },
    { sku: 'MAT-PPA-15', qty: Math.ceil(area * 0.09), reason: 'Pipa PVC plumbing (estimasi template 0,09 batang/m²)', confidence: 0 },
    { sku: 'MAT-PLS-12', qty: Math.ceil(area * 0.4), reason: 'Mortar plesteran (estimasi template 0,4 sak/m²)', confidence: 0 },
    { sku: 'JSA-DES-01', qty: area, reason: 'Jasa desain arsitektur & engineering per m²', confidence: 0 },
    { sku: 'JSA-KON-01', qty: area, reason: 'Jasa konstruksi per m²', confidence: 0 },
  ]
  const items = buildItemsFromCatalog(catalog, rawItems)
  const analysis = {
    buildingType: projectType || 'Rumah Tinggal',
    estimatedAreaM2: area,
    confidence: null,
    assumptions: [
      `Simulasi memakai luas bangunan ${area} m² (input pengguna atau default 36 m²).`,
      'Kuantitas material memakai rasio template per m², bukan hasil identifikasi isi gambar.',
      'Harga satuan diambil dari katalog produk & jasa aktif di database.',
      'Tidak termasuk ongkos kirim, pekerjaan luar lingkup, dan harga pasar khusus lokasi.',
    ],
    uncertainties: [
      'Layanan AI belum terhubung sehingga gambar tidak dianalisis.',
      'Jenis struktur, jumlah lantai, dan spesifikasi finish dapat mengubah volume pekerjaan secara signifikan.',
      'Harga katalog dapat berubah sewaktu-waktu.',
    ],
    elements: simulationElements(area, projectType),
  }
  return summarize(items, analysis, 'simulation', {
    configured: false,
    provider: 'Simulasi lokal (bukan AI)',
  }, area)
}

async function runAiAnalysis({ imageDataUrl, projectType, areaM2, location, notes, catalog, config }) {
  const catalogLines = catalog.map((p) => (
    `${p.sku} | ${p.name} | kategori=${p.category} | satuan=${p.unit} | min_order=${p.min_order} | harga_produk=${p.productPrice} | harga_jasa=${p.servicePrice}`
  )).join('\n')

  const prompt = `Anda adalah quantity surveyor senior di Indonesia. Analisis gambar properti/bangunan yang diberikan dan estimasi RAB (Rencana Anggaran Biaya) awal yang realistis.

Konteks pengguna:
- Jenis proyek: ${projectType || 'tidak disebutkan'}
- Luas bangunan yang disebut pengguna: ${areaM2 ? `${areaM2} m²` : 'tidak disebutkan (estimasi dari gambar)'}
- Lokasi: ${location || 'tidak disebutkan'}
- Catatan: ${notes || '-'}

Gunakan HANYA SKU dari katalog aktif berikut (harga akan dihitung ulang oleh sistem dari database):
${catalogLines}

Balas HANYA dengan JSON valid (tanpa markdown) dengan skema:
{
  "building_type": "string",
  "estimated_area_m2": number,
  "confidence": number 0..1,
  "assumptions": ["asumsi yang dipakai"],
  "uncertainties": ["hal yang belum pasti karena keterbatasan gambar"],
  "elements": [
    { "name": "elemen pekerjaan", "category": "persiapan|struktur|dinding|atap|lantai|plumbing|listrik|finishing|jasa", "volume": number, "unit": "m²|m³|unit|set", "confidence": number 0..1, "basis": "dasar estimasi" }
  ],
  "items": [
    { "sku": "SKU dari katalog", "qty": number, "reason": "alasan kebutuhan", "confidence": number 0..1 }
  ]
}
Aturan: qty harus memenuhi min_order; estimasi volume pekerjaan dan jasa harus dipisah; jika gambar tidak cukup jelas, turunkan confidence dan tulis ketidakpastian. Jangan mengarang detail yang tidak terlihat.`

  let response
  try {
    response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        max_tokens: 2500,
        messages: [
          { role: 'system', content: 'Anda asisten estimasi biaya konstruksi yang hanya mengembalikan JSON valid.' },
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: imageDataUrl, detail: 'high' } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(60000),
    })
  } catch (err) {
    const error = new Error(`Gagal menghubungi layanan AI: ${err.message}`)
    error.status = 502
    throw error
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    const error = new Error(`Layanan AI mengembalikan status ${response.status}${text ? `: ${text.slice(0, 240)}` : ''}`)
    error.status = 502
    throw error
  }

  const payload = await response.json()
  const content = payload?.choices?.[0]?.message?.content
  const rawText = Array.isArray(content) ? content.map((c) => c?.text || '').join('\n') : String(content || '')
  let parsed
  try {
    const cleaned = rawText.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim()
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    parsed = JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned)
  } catch {
    const error = new Error('Respons layanan AI bukan JSON yang valid.')
    error.status = 502
    throw error
  }

  const items = buildItemsFromCatalog(catalog, Array.isArray(parsed.items) ? parsed.items : [])
  if (items.length === 0) {
    const error = new Error('Layanan AI tidak mengembalikan item katalog yang valid.')
    error.status = 502
    throw error
  }

  const aiArea = Number(parsed.estimated_area_m2)
  const area = aiArea > 0 ? Math.round(aiArea * 100) / 100 : (Number(areaM2) > 0 ? Number(areaM2) : null)
  const analysis = {
    buildingType: String(parsed.building_type || projectType || 'Bangunan').slice(0, 160),
    estimatedAreaM2: area,
    confidence: Number.isFinite(Number(parsed.confidence)) ? clamp01(parsed.confidence) : null,
    assumptions: (Array.isArray(parsed.assumptions) ? parsed.assumptions : []).map((s) => String(s).slice(0, 300)).slice(0, 12),
    uncertainties: (Array.isArray(parsed.uncertainties) ? parsed.uncertainties : []).map((s) => String(s).slice(0, 300)).slice(0, 12),
    elements: (Array.isArray(parsed.elements) ? parsed.elements : []).map((el) => ({
      name: String(el?.name || '').slice(0, 160),
      category: String(el?.category || '').slice(0, 40),
      volume: Number(el?.volume) || 0,
      unit: String(el?.unit || '').slice(0, 24),
      confidence: clamp01(el?.confidence),
      basis: String(el?.basis || '').slice(0, 240),
    })).slice(0, 40),
  }
  return summarize(items, analysis, 'ai', {
    configured: true,
    provider: `${config.model} (${config.baseUrl})`,
    model: config.model,
  }, area)
}

export async function analyzePropertyImage(input = {}) {
  const imageDataUrl = String(input.imageDataUrl || '')
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(imageDataUrl)) {
    const error = new Error('Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP.')
    error.status = 422
    throw error
  }
  if (imageDataUrl.length > MAX_IMAGE_CHARS) {
    const error = new Error('Ukuran gambar terlalu besar. Maksimal sekitar 8 MB.')
    error.status = 413
    throw error
  }
  const projectType = String(input.projectType || '').slice(0, 80)
  const location = String(input.location || '').slice(0, 120)
  const notes = String(input.notes || '').slice(0, 500)
  const areaM2 = Number(input.areaM2) > 0 ? Math.min(1000000, Number(input.areaM2)) : null

  const config = getAiConfig()
  const catalog = await loadCatalog()
  if (!config.configured) {
    return runSimulation({ areaM2, projectType, catalog, config })
  }
  return runAiAnalysis({ imageDataUrl, projectType, areaM2, location, notes, catalog, config })
}

export { TAX_RATE, normalizePrices }
