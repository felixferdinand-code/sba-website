export const idr = (n) =>
  'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')

export const idrCompact = (n) => {
  const v = Number(n) || 0
  if (v >= 1_000_000_000) return 'Rp ' + (v / 1_000_000_000).toFixed(v >= 10_000_000_000 ? 0 : 1).replace('.', ',') + ' M'
  if (v >= 1_000_000) return 'Rp ' + (v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1).replace('.', ',') + ' jt'
  if (v >= 1_000) return 'Rp ' + (v / 1_000).toFixed(0) + ' rb'
  return idr(v)
}

export const num = (n) => Number(n || 0).toLocaleString('id-ID')

export const dateId = (value) => {
  if (!value) return '-'
  const d = new Date(value.includes?.('T') ? value : String(value).replace(' ', 'T') + 'Z')
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const dateTimeId = (value) => {
  if (!value) return '-'
  const d = new Date(value.includes?.('T') ? value : String(value).replace(' ', 'T') + 'Z')
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' +
    d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

export const CATEGORY_LABEL = {
  material: 'Material Bangunan',
  prefabrikasi: 'Produk Prefabrikasi',
  jasa: 'Jasa Konstruksi',
}

export const STATUS_TONE = {
  'New Lead': 'blue',
  Contacted: 'amber',
  'Quotation Sent': 'violet',
  Deal: 'green',
  Cancelled: 'gray',
  Draft: 'gray',
  Sent: 'violet',
  Accepted: 'green',
  Rejected: 'red',
  Expired: 'gray',
  'Not Started': 'gray',
  'In Progress': 'blue',
  Completed: 'green',
  Delayed: 'red',
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'A'
}

export function classNames(...args) {
  return args.filter(Boolean).join(' ')
}
