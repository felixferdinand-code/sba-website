import { db } from './db.js'

// Tahapan pekerjaan konstruksi yang dipakai untuk memantau progress pekerjaan.
// Setiap template berbobot total 100% sehingga progress keseluruhan dapat dihitung.
const TEMPLATES = {
  konstruksi: [
    { name: 'Persiapan & Mobilisasi', description: 'Perizinan, pematangan lahan, mobilisasi alat dan material.', weight: 5, days: 14 },
    { name: 'Desain & Shop Drawing', description: 'Gambar kerja, perhitungan struktur, dan persetujuan desain.', weight: 10, days: 21 },
    { name: 'Pekerjaan Tanah & Pondasi', description: 'Galian, urugan, pondasi, sloof, dan pekerjaan tanah lain.', weight: 15, days: 30 },
    { name: 'Struktur', description: 'Kolom, balok, pelat, dan struktur utama bangunan.', weight: 25, days: 60 },
    { name: 'Dinding & Atap', description: 'Pasangan dinding, plesteran, rangka dan penutup atap.', weight: 15, days: 30 },
    { name: 'MEP', description: 'Instalasi mekanikal, elektrikal, dan plumbing.', weight: 15, days: 30 },
    { name: 'Finishing', description: 'Lantai, plafon, pengecatan, kusen, dan finishing akhir.', weight: 10, days: 30 },
    { name: 'Testing & Serah Terima', description: 'Commissioning, pembersihan, pemeriksaan akhir, dan serah terima.', weight: 5, days: 14 },
  ],
  industri: [
    { name: 'Persiapan & Mobilisasi', description: 'Perizinan, mobilisasi alat berat, dan pematangan lahan.', weight: 5, days: 14 },
    { name: 'Desain & Perizinan', description: 'Desain rekayasa, shop drawing baja, dan perizinan.', weight: 8, days: 21 },
    { name: 'Pondasi & Lantai Kerja', description: 'Pondasi, sloof, dan lantai kerja gudang/pabrik.', weight: 15, days: 30 },
    { name: 'Struktur Baja', description: 'Fabrikasi dan erection kolom, balok, dan rangka atap baja.', weight: 27, days: 60 },
    { name: 'Atap & Dinding', description: 'Atap metal, dinding panel sandwich, dan penutup bangunan.', weight: 17, days: 30 },
    { name: 'MEP & Utilitas', description: 'Kelistrikan, penerangan, drainase, dan utilitas.', weight: 13, days: 30 },
    { name: 'Finishing & Testing', description: 'Lantai, finishing, pengujian fungsi, dan pembersihan.', weight: 10, days: 21 },
    { name: 'Serah Terima', description: 'Pemeriksaan akhir, dokumen mutu, dan serah terima pekerjaan.', weight: 5, days: 14 },
  ],
  interior: [
    { name: 'Survey & Desain', description: 'Pengukuran lokasi, konsep desain, dan gambar kerja.', weight: 10, days: 14 },
    { name: 'Persiapan & Proteksi Area', description: 'Mobilisasi, proteksi area kerja, dan penjadwalan.', weight: 5, days: 7 },
    { name: 'Partisi & Plafon', description: 'Partisi, rangka plafon, dan pekerjaan dinding interior.', weight: 20, days: 21 },
    { name: 'MEP & Lighting', description: 'Instalasi listrik, penerangan, AC, dan data.', weight: 15, days: 21 },
    { name: 'Lantai & Finishing', description: 'Lantai, pengecatan, dan finishing permukaan.', weight: 20, days: 21 },
    { name: 'Furniture & Instalasi', description: 'Fabrikasi dan pemasangan furniture serta perlengkapan.', weight: 20, days: 21 },
    { name: 'Testing & Pembersihan', description: 'Pengujian fungsi, defect list, dan pembersihan.', weight: 5, days: 7 },
    { name: 'Serah Terima', description: 'Pemeriksaan akhir dan serah terima kepada klien.', weight: 5, days: 7 },
  ],
  renovasi: [
    { name: 'Survey & Assessment', description: 'Pemeriksaan struktur, kondisi existing, dan kebutuhan renovasi.', weight: 10, days: 14 },
    { name: 'Desain & Persetujuan', description: 'Gambar kerja renovasi dan persetujuan lingkup.', weight: 10, days: 14 },
    { name: 'Persiapan & Pembongkaran', description: 'Proteksi area, pembongkaran, dan pembersihan.', weight: 15, days: 14 },
    { name: 'Struktur & Perbaikan', description: 'Perbaikan struktur, dinding, dan pekerjaan sipil.', weight: 20, days: 30 },
    { name: 'MEP', description: 'Perbaikan dan instalasi ulang mekanikal, elektrikal, plumbing.', weight: 15, days: 21 },
    { name: 'Finishing', description: 'Lantai, plafon, pengecatan, dan finishing interior/eksterior.', weight: 20, days: 30 },
    { name: 'Testing & Pembersihan', description: 'Pengujian fungsi dan pembersihan akhir.', weight: 5, days: 7 },
    { name: 'Serah Terima', description: 'Pemeriksaan akhir dan serah terima.', weight: 5, days: 7 },
  ],
  prefabrikasi: [
    { name: 'Konfirmasi Pesanan & Desain', description: 'Konfirmasi spesifikasi, layout, dan gambar produksi.', weight: 10, days: 7 },
    { name: 'Produksi Pabrik', description: 'Fabrikasi struktur, panel, dan finishing di pabrik.', weight: 35, days: 21 },
    { name: 'Quality Control', description: 'Pemeriksaan mutu sebelum pengiriman.', weight: 10, days: 5 },
    { name: 'Pengiriman & Mobilisasi', description: 'Pengiriman unit/material ke lokasi dan mobilisasi alat.', weight: 15, days: 7 },
    { name: 'Instalasi & Pemasangan', description: 'Perakitan, instalasi listrik/plumbing, dan penyelesaian di lokasi.', weight: 20, days: 14 },
    { name: 'Testing & Serah Terima', description: 'Pengujian fungsi, pembersihan, dan serah terima.', weight: 10, days: 5 },
  ],
  pengadaan: [
    { name: 'Konfirmasi Pesanan & Pembayaran', description: 'Verifikasi pesanan, kuantitas, dan pembayaran.', weight: 10, days: 3 },
    { name: 'Pengadaan & Produksi', description: 'Penyiapan material/produk sesuai pesanan.', weight: 30, days: 10 },
    { name: 'Quality Control & Packing', description: 'Pemeriksaan mutu dan pengemasan.', weight: 15, days: 3 },
    { name: 'Pengiriman', description: 'Pengiriman ke lokasi tujuan.', weight: 25, days: 7 },
    { name: 'Instalasi / Penyerahan', description: 'Instalasi bila termasuk lingkup atau penyerahan barang.', weight: 15, days: 5 },
    { name: 'Serah Terima & Dokumentasi', description: 'Konfirmasi penerimaan dan dokumentasi.', weight: 5, days: 2 },
  ],
}

export function templateForCategory(category = '') {
  const c = String(category).toLowerCase()
  if (c.includes('industri') || c.includes('gudang') || c.includes('pabrik')) return TEMPLATES.industri
  if (c.includes('interior') || c.includes('fit')) return TEMPLATES.interior
  if (c.includes('renovasi')) return TEMPLATES.renovasi
  return TEMPLATES.konstruksi
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export async function ensureProjectMilestones(project) {
  if (!project?.id) return
  const count = (await db.prepare('SELECT COUNT(*)::int AS n FROM project_milestones WHERE project_id = ?').get(project.id)).n
  if (count > 0) return
  const template = templateForCategory(project.category)
  let cursor = new Date(Date.UTC(Number(project.year) || new Date().getFullYear(), 0, 1))
  const insert = db.prepare(`INSERT INTO project_milestones
    (project_id, seq, name, description, weight, status, progress, planned_start, planned_end)
    VALUES (?, ?, ?, ?, ?, 'Not Started', 0, ?, ?)`)
  for (let i = 0; i < template.length; i++) {
    const t = template[i]
    const start = addDays(cursor, 0)
    const end = addDays(cursor, t.days)
    await insert.run(project.id, i + 1, t.name, t.description, t.weight, start, end)
    cursor = new Date(Date.UTC(...end.split('-').map((v, idx) => idx === 1 ? Number(v) - 1 : Number(v))))
  }
}

export async function ensureAllProjectMilestones() {
  const projects = await db.prepare('SELECT id, category, year FROM projects ORDER BY id').all()
  for (const project of projects) await ensureProjectMilestones(project)
}

export function templateForQuotation(quotation, items = []) {
  const text = `${quotation?.project_name || ''} ${items.map((i) => `${i.name || ''} ${i.category || ''}`).join(' ')}`.toLowerCase()
  const hasService = items.some((i) => i.category === 'jasa')
  if (hasService) {
    if (text.includes('interior') || text.includes('fit-out') || text.includes('fit out')) return { key: 'interior', template: TEMPLATES.interior }
    if (text.includes('renovasi') || text.includes('retrofit')) return { key: 'renovasi', template: TEMPLATES.renovasi }
    return { key: 'konstruksi', template: TEMPLATES.konstruksi }
  }
  if (items.some((i) => i.category === 'prefabrikasi') || text.includes('prefab') || text.includes('cabin') || text.includes('pod') || text.includes('gudang')) {
    return { key: 'prefabrikasi', template: TEMPLATES.prefabrikasi }
  }
  return { key: 'pengadaan', template: TEMPLATES.pengadaan }
}

export async function ensureQuotationMilestones(quotationId) {
  const quote = await db.prepare('SELECT * FROM quotations WHERE id = ?').get(quotationId)
  if (!quote) return
  const count = (await db.prepare('SELECT COUNT(*)::int AS n FROM quotation_milestones WHERE quotation_id = ?').get(quote.id)).n
  if (count > 0) return
  const items = await db.prepare('SELECT name, category, sku FROM quotation_items WHERE quotation_id = ?').all(quote.id)
  const { template } = templateForQuotation(quote, items)
  let cursor = new Date(quote.created_at || Date.now())
  const insert = db.prepare(`INSERT INTO quotation_milestones
    (quotation_id, seq, name, description, weight, status, progress, planned_start, planned_end)
    VALUES (?, ?, ?, ?, ?, 'Not Started', 0, ?, ?)`)
  for (let i = 0; i < template.length; i++) {
    const t = template[i]
    const start = addDays(cursor, 0)
    const end = addDays(cursor, t.days)
    await insert.run(quote.id, i + 1, t.name, t.description, t.weight, start, end)
    cursor = new Date(Date.UTC(...end.split('-').map((v, idx) => idx === 1 ? Number(v) - 1 : Number(v))))
  }
}

export async function ensureAllQuotationMilestones() {
  const quotes = await db.prepare("SELECT id FROM quotations WHERE status = 'Accepted' ORDER BY id").all()
  for (const quote of quotes) await ensureQuotationMilestones(quote.id)
}

export const MILESTONE_STATUSES = ['Not Started', 'In Progress', 'Completed', 'Delayed']
export { TEMPLATES }
