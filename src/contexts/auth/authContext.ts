import { createContext } from 'react'
import type { AuthContextValue } from '../../types/auth'

// El valor inicial es null: si alguien usa el contexto fuera del provider,
// el hook useAuth lo detecta y lanza un error claro (guard).
export const AuthContext = createContext<AuthContextValue | null>(null)
