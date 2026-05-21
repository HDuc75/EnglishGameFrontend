import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'

export function ProtectedRoute({
  children,
  requireAdmin
}: {
  children: JSX.Element
  requireAdmin?: boolean
}) {
  const { auth } = useAuth()

  if (!auth) return <Navigate to="/login" replace />
  if (requireAdmin && auth.role !== 1) return <Navigate to="/" replace />
  return children
}
