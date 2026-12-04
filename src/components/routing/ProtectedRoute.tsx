import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { LoadingState } from '../feedback/LoadingState'

// Guard de rutas que requieren sesión (cualquier rol).
// Orden de checks: 1) loading  2) user. Si evaluáramos "user" antes de que termine
// "loading", un usuario con sesión válida sería enviado al login al recargar la página.
export function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingState message="Verificando sesión…" fullScreen />

  if (!user) {
    // "replace": la redirección no queda en el historial (el botón Atrás no rebota).
    // "state.from": después del login volvemos a la página que quería ver.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
