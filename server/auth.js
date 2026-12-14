import { db } from './db.js'
import { sha256, randomToken } from './security.js'

const COOKIE = 'sba_session'
const SESSION_DAYS = 7

export async function createSession(res, userId) {
  const token = randomToken(32)
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  await db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now())
  await db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha256(token), userId, expiresAt)
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: '/',
  })
}

export async function destroySession(req, res) {
  const token = req.cookies?.[COOKIE]
  if (token) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
  res.clearCookie(COOKIE, { path: '/' })
}

export async function currentUser(req) {
  const token = req.cookies?.[COOKIE]
  if (!token) return null
  const row = await db.prepare(`
    SELECT u.id, u.name, u.email, u.role, s.expires_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `).get(sha256(token), Date.now())
  return row || null
}

export async function requireAuth(req, res, next) {
  try {
    const user = await currentUser(req)
    if (!user) return res.status(401).json({ error: 'Sesi berakhir. Silakan login kembali.' })
    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const user = await currentUser(req)
    if (!user) return res.status(401).json({ error: 'Sesi berakhir. Silakan login kembali.' })
    if (user.role !== 'admin') return res.status(403).json({ error: 'Area ini khusus administrator.' })
    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

export function originGuard(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next()
  const origin = req.headers.origin
  if (!origin) return next()
  try {
    const originHost = new URL(origin).host
    const host = req.headers.host
    const allowed = new Set([host, 'localhost:5173', 'localhost:4000', '127.0.0.1:5173', '127.0.0.1:4000'])
    if (!allowed.has(originHost)) {
      return res.status(403).json({ error: 'Permintaan ditolak (origin tidak dikenal).' })
    }
  } catch {
    return res.status(403).json({ error: 'Permintaan ditolak (origin tidak valid).' })
  }
  next()
}

const buckets = new Map()
export function rateLimit({ windowMs, max, key = 'umum' }) {
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown'
    const id = `${key}:${ip}`
    const now = Date.now()
    let bucket = buckets.get(id)
    if (!bucket || bucket.resetAt < now) {
      bucket = { count: 0, resetAt: now + windowMs }
      buckets.set(id, bucket)
    }
    bucket.count++
    if (bucket.count > max) {
      const retry = Math.ceil((bucket.resetAt - now) / 1000)
      res.setHeader('Retry-After', String(retry))
      return res.status(429).json({ error: `Terlalu banyak permintaan. Coba lagi dalam ${retry} detik.` })
    }
    next()
  }
}
