import { ENV } from '@/config/env'
import type { AuthUser } from '@/types/auth'

function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function getAuthToken(): string | null {
  const storage = getSessionStorage()
  if (!storage) {
    return null
  }
  const value = storage.getItem(ENV.AUTH_TOKEN_STORAGE_KEY)
  return value && value.trim().length > 0 ? value : null
}

export function setAuthToken(token: string): void {
  const storage = getSessionStorage()
  if (!storage) {
    return
  }
  storage.setItem(ENV.AUTH_TOKEN_STORAGE_KEY, token)
}

export function clearAuthToken(): void {
  const storage = getSessionStorage()
  if (!storage) {
    return
  }
  storage.removeItem(ENV.AUTH_TOKEN_STORAGE_KEY)
  storage.removeItem(ENV.AUTH_USER_STORAGE_KEY)
}

export function getStoredUser(): AuthUser | null {
  const storage = getSessionStorage()
  if (!storage) {
    return null
  }
  const raw = storage.getItem(ENV.AUTH_USER_STORAGE_KEY)
  if (!raw) {
    return null
  }
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    storage.removeItem(ENV.AUTH_USER_STORAGE_KEY)
    return null
  }
}

export function setStoredUser(user: AuthUser): void {
  const storage = getSessionStorage()
  if (!storage) {
    return
  }
  storage.setItem(ENV.AUTH_USER_STORAGE_KEY, JSON.stringify(user))
}
