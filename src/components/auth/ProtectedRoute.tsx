import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import type { UserRole } from '@/types'

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles: UserRole[]
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, appUser, loading } = useAuth()

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!user || !appUser) return <Navigate to="/login" replace />

  if (!allowedRoles.includes(appUser.role)) {
    if (appUser.role === 'superAdmin') return <Navigate to="/super-admin" replace />
    if (appUser.role === 'chairman') return <Navigate to={`/building/${appUser.buildingId}`} replace />
    return <Navigate to={`/building/${appUser.buildingId}/resident`} replace />
  }

  return <>{children}</>
}
