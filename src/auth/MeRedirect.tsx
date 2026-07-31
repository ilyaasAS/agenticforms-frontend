import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

/**
 * Alias UX : /me → compte si session cookie valide, sinon /login.
 */
export function MeRedirect() {
  const { isAuthenticated, isAuthLoading } = useAuth()

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm text-black/60">
        Chargement de la session…
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard/account" replace />
  }

  return <Navigate to="/login" replace state={{ from: '/dashboard/account' }} />
}
