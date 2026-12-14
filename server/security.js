import crypto from 'node:crypto'

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt:${salt}:${derived}`
}

export function verifyPassword(password, stored) {
  try {
    const [algo, salt, digest] = stored.split(':')
    if (algo !== 'scrypt' || !salt || !digest) return false
    const derived = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(digest, 'hex')
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex')
}

export function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}
