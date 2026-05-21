import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'

/** Chỉ cho phép admin (role === 1) vào. Non-admin redirect về /topics. */
export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { auth } = useAuth()
  if (!auth) return <Navigate to="/login" replace />
  if (auth.role !== 1) return <Navigate to="/topics" replace />
  return <>{children}</>
}
