export async function api(path, { method = 'GET', body } = {}) {
  const options = {
    method,
    credentials: 'include',
    headers: {},
  }
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(`/api${path}`, options)
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi Anda.')
  }

  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }

  if (!res.ok) {
    const error = new Error(json?.error || `Permintaan gagal (${res.status}).`)
    error.status = res.status
    error.details = json?.details
    throw error
  }
  return json?.data ?? json
}

export function accountPdfUrl(id) {
  return `/api/account/quotations/${encodeURIComponent(id)}/pdf`
}

export function adminPdfUrl(id) {
  return `/api/admin/quotations/${id}/pdf`
}
