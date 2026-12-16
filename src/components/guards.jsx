import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from './Spinner.jsx'
import { isPrivileged } from '../utils/roles.js'

// Only approved, signed-in members can pass through.
export function RequireAuth() {
  const { user, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (profile?.status === 'pending') return <Navigate to="/pending" replace />
  if (profile?.status === 'banned') return <Navigate to="/login" replace />
  return <Outlet />
}

// Only admins (or the owner) can pass through.
export function RequireAdmin() {
  const { profile } = useAuth()
  if (!isPrivileged(profile?.role)) return <Navigate to="/" replace />
  return <Outlet />
}
