import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { LoadingState } from '../feedback/LoadingState'

// Guard de rutas de administración. Orden obligatorio: 1) loading  2) user  3) role.
// Esto protege la NAVEGACIÓN (UX). La protección real de los DATOS está en las
// reglas de Firestore, porque el código del navegador se puede manipular.
export function AdminRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingState message="Verificando permisos…" fullScreen />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.role !== 'admin') return <Navigate to="/" replace />

  return <Outlet />
}
