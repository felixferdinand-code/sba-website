export const LEAD_STATUSES = ['New Lead', 'Contacted', 'Quotation Sent', 'Deal', 'Cancelled']
export const QUOTE_STATUSES = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired']
export const PRODUCT_CATEGORIES = ['material', 'prefabrikasi', 'jasa']
export const FOLLOWUP_TYPES = ['Catatan', 'Telepon', 'WhatsApp', 'Email', 'Meeting', 'Survey', 'Quotation', 'Deal']

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export function str(value, { field, min = 0, max = 500, required = false } = {}) {
  if (value === undefined || value === null) value = ''
  if (typeof value !== 'string') throw new HttpError(422, `${field} tidak valid.`)
  const v = value.trim()
  if (required && v.length < Math.max(1, min)) throw new HttpError(422, `${field} wajib diisi${min > 1 ? ` minimal ${min} karakter` : ''}.`)
  if (v.length > max) throw new HttpError(422, `${field} maksimal ${max} karakter.`)
  return v
}

export function email(value, { field = 'Email', required = false } = {}) {
  const v = str(value, { field, max: 160, required })
  if (!v && !required) return ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) throw new HttpError(422, `${field} tidak valid.`)
  return v.toLowerCase()
}

export function phone(value, { field = 'Nomor WhatsApp', required = true } = {}) {
  const v = str(value, { field, max: 30, required })
  if (!v) return ''
  const digits = v.replace(/[\s\-().+]/g, '')
  if (!/^\d{8,15}$/.test(digits)) throw new HttpError(422, `${field} tidak valid (8–15 digit).`)
  return v
}

export function num(value, { field, min = 0, max = 1e12, required = true, fallback = 0 } = {}) {
  if ((value === undefined || value === null || value === '') && !required) return fallback
  const n = Number(value)
  if (!Number.isFinite(n)) throw new HttpError(422, `${field} harus berupa angka.`)
  if (n < min || n > max) throw new HttpError(422, `${field} harus antara ${min} dan ${max}.`)
  return n
}

export function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw new HttpError(422, `${field} tidak valid. Pilihan: ${allowed.join(', ')}.`)
  return value
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
}

export function parseJsonArray(value, fallback = []) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : fallback
    } catch {
      return fallback
    }
  }
  return fallback
}

export function formatIdr(n) {
  return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')
}
