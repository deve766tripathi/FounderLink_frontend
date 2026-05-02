export function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null

  const parts = token.split('.')
  if (parts.length !== 3) return null

  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

export function isTokenExpired(token) {
  const payload = decodeJwtPayload(token)
  if (!payload?.exp) return false
  return Date.now() >= payload.exp * 1000
}

export function normalizeRole(rawRole) {
  if (!rawRole) return null
  return String(rawRole).trim().toUpperCase()
}

export function buildUserFromTokenPayload(payload, fallbackEmail) {
  if (!payload) return null
  const email = payload.sub || fallbackEmail || ''
  return {
    email,
    name: email,
    role: normalizeRole(payload.role),
  }
}
