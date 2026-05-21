import React, { createContext, useContext, useMemo, useState } from 'react'
import { AuthResponse } from '@/types/api'
import { clearAuth, getAuth, setAuth } from './authStore'

type AuthCtx = {
  auth: AuthResponse | null
  set: (a: AuthResponse | null) => void
  logout: () => void
}

const Ctx = createContext<AuthCtx | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuthState] = useState<AuthResponse | null>(() => getAuth())

  const api = useMemo<AuthCtx>(() => {
    return {
      auth,
      set: (a) => {
        setAuthState(a)
        if (a) setAuth(a)
        else clearAuth()
      },
      logout: () => {
        setAuthState(null)
        clearAuth()
      }
    }
  }, [auth])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
