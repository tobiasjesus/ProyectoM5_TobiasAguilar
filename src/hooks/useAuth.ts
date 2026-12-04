import { useContext } from 'react'
import { AuthContext } from '../contexts/auth/authContext'
import type { AuthContextValue } from '../types/auth'

// API pública del estado de autenticación. Los componentes usan este hook,
// nunca useContext(AuthContext) directo.
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    // Guard: mensaje claro en vez de "Cannot read properties of null".
    throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  }
  return context
}
