import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { buildUserFromTokenPayload, decodeJwtPayload, isTokenExpired, normalizeRole } from '../utils/auth'

const AuthContext = createContext(null)

function clearAuthStorage() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

function readPersistedAuth() {
  const token = localStorage.getItem('token')
  if (!token || isTokenExpired(token)) {
    clearAuthStorage()
    return { token: null, user: null }
  }

  let storedUser = null
  try {
    storedUser = JSON.parse(localStorage.getItem('user'))
  } catch {
    storedUser = null
  }

  const payload = decodeJwtPayload(token)
  // If payload is missing or invalid, clear auth
  if (!payload) {
    clearAuthStorage()
    return { token: null, user: null }
  }
  const fallbackUser = buildUserFromTokenPayload(payload, storedUser?.email)
  const user = {
    email: storedUser?.email || fallbackUser?.email || null,
    name: storedUser?.name || fallbackUser?.name || null,
    role: normalizeRole(storedUser?.role || fallbackUser?.role),
  }
  // If user is not valid, clear auth
  if (!user.email || !user.role) {
    clearAuthStorage()
    return { token: null, user: null }
  }
  return { token, user }
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => readPersistedAuth())

  const login = (tokenStr, userData) => {
    if (!tokenStr || isTokenExpired(tokenStr)) {
      clearAuthStorage()
      setAuthState({ token: null, user: null })
      return
    }

    const payload = decodeJwtPayload(tokenStr)
    const tokenUser = buildUserFromTokenPayload(payload, userData?.email)
    const user = {
      email: userData?.email || tokenUser?.email || null,
      name: userData?.name || tokenUser?.name || null,
      role: normalizeRole(userData?.role || tokenUser?.role),
    }

    localStorage.setItem('token', tokenStr)
    localStorage.setItem('user', JSON.stringify(user))
    setAuthState({ token: tokenStr, user })
  }

  const logout = () => {
    clearAuthStorage()
    setAuthState({ token: null, user: null })
  }

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === 'token' || event.key === 'user' || event.key === null) {
        setAuthState(readPersistedAuth())
      }
    }

    const handleForcedLogout = () => {
      logout()
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('auth:logout', handleForcedLogout)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('auth:logout', handleForcedLogout)
    }
  }, [])

  const getRole = () => {
    if (authState.user?.role) return authState.user.role
    const payload = decodeJwtPayload(authState.token)
    return normalizeRole(payload?.role)
  }

  const isAuthenticated = Boolean(authState.token) && !isTokenExpired(authState.token)

  const value = useMemo(() => ({
    user: authState.user,
    token: authState.token,
    login,
    logout,
    getRole,
    isAuthenticated,
  }), [authState.token, authState.user, isAuthenticated])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
