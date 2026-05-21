import { AuthResponse } from '@/types/api'

const KEY = 'englishgame.auth'

export function getAuth(): AuthResponse | null {
  const raw = localStorage.getItem(KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthResponse
  } catch {
    return null
  }
}

export function setAuth(auth: AuthResponse) {
  localStorage.setItem(KEY, JSON.stringify(auth))
}

export function clearAuth() {
  localStorage.removeItem('auth')
}
