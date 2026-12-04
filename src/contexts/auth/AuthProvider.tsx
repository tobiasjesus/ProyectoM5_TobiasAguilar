import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AuthContext } from './authContext'
import {
  loginWithEmail,
  loginWithGooglePopup,
  logoutUser,
  registerWithEmail,
  subscribeToAuthChanges,
} from '../../services/authService'
import { createCustomerProfile, getUserProfile } from '../../services/userService'
import type { AppUser, AuthContextValue, AuthIdentity } from '../../types/auth'

function resolveDisplayName(identity: AuthIdentity, pendingName: string | null): string {
  return identity.displayName || pendingName || identity.email.split('@')[0]
}

// AuthProvider NO "maneja usuarios": SINCRONIZA el estado de Firebase Auth con React.
// Firebase es la fuente de verdad y emite cambios; el listener es el ÚNICO que actualiza "user".
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true) // arranca en true: todavía no sabemos si hay sesión
  const [error, setError] = useState<string | null>(null)

  // Nombre ingresado en el registro: cuando el listener se dispara, updateProfile
  // todavía no terminó, así que el listener toma el nombre de acá.
  const pendingDisplayNameRef = useRef<string | null>(null)
  // Cada evento del listener tiene un número; si llega uno más nuevo (ej. logout
  // mientras se cargaba el perfil), el resultado del evento viejo se descarta.
  const latestEventRef = useRef(0)

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges(async (identity) => {
      const eventId = ++latestEventRef.current

      if (!identity) {
        setUser(null)
        setLoading(false)
        return
      }

      // Hay sesión, pero falta el ROL: seguimos en loading para que las rutas
      // protegidas no tomen decisiones todavía (evita redirecciones prematuras).
      setLoading(true)
      try {
        // Si el perfil no existe (registro nuevo o primer ingreso con Google), se crea
        // como 'customer'. Acá se resuelve la race condition del registro: el listener
        // se dispara antes de que el formulario termine, y es él quien crea el perfil.
        const profile =
          (await getUserProfile(identity.uid)) ??
          (await createCustomerProfile(
            identity,
            resolveDisplayName(identity, pendingDisplayNameRef.current),
          ))
        if (eventId !== latestEventRef.current) return
        pendingDisplayNameRef.current = null
        setError(null)
        setUser(profile)
      } catch (err: unknown) {
        if (eventId !== latestEventRef.current) return
        console.error('[AuthProvider] No se pudo cargar el perfil del usuario', err)
        // Sin perfil confiable no asumimos permisos: cerramos la sesión.
        setUser(null)
        setError('No pudimos cargar tu perfil. Intentá ingresar de nuevo.')
        void logoutUser()
      } finally {
        if (eventId === latestEventRef.current) setLoading(false)
      }
    })
    return unsubscribe // cleanup: evita listeners duplicados y memory leaks
  }, [])

  // Las acciones NO llaman a setUser: solo hablan con Firebase.
  // El listener de arriba se entera del cambio y actualiza el estado.
  const signup = useCallback(async (email: string, password: string, displayName: string) => {
    setError(null)
    pendingDisplayNameRef.current = displayName.trim()
    try {
      await registerWithEmail(email.trim(), password, displayName.trim())
    } catch (err: unknown) {
      pendingDisplayNameRef.current = null
      throw err // el formulario traduce el código de error a un mensaje
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setError(null)
    await loginWithEmail(email.trim(), password)
  }, [])

  const loginWithGoogle = useCallback(async () => {
    setError(null)
    await loginWithGooglePopup()
  }, [])

  const logout = useCallback(async () => {
    setError(null)
    await logoutUser()
  }, [])

  // useMemo: el objeto value solo cambia cuando cambia el estado,
  // así los consumidores no se re-renderizan en cada render del provider.
  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, error, signup, login, loginWithGoogle, logout }),
    [user, loading, error, signup, login, loginWithGoogle, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
