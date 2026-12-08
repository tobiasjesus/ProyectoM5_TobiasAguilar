import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from './useAuth'
import { AuthProvider } from '../contexts/auth/AuthProvider'
import type { AppUser, AuthIdentity } from '../types/auth'

// Firebase NO se usa: se reemplazan los services. El listener se captura para
// poder "emitir" cambios de sesión desde el test, como haría Firebase.
// El callback real del AuthProvider es async: por eso cada emisión va dentro de `await act(async …)`.
let emitAuth: (identity: AuthIdentity | null) => void = () => {}
const unsubscribe = vi.fn()

vi.mock('../services/authService', () => ({
  subscribeToAuthChanges: vi.fn(),
  registerWithEmail: vi.fn(),
  loginWithEmail: vi.fn(),
  loginWithGooglePopup: vi.fn(),
  logoutUser: vi.fn(),
}))
vi.mock('../services/userService', () => ({ getUserProfile: vi.fn(), createCustomerProfile: vi.fn() }))

import { loginWithEmail, logoutUser, subscribeToAuthChanges } from '../services/authService'
import { createCustomerProfile, getUserProfile } from '../services/userService'

const identity: AuthIdentity = { uid: 'u1', email: 'ana@test.com', displayName: null }
const profile: AppUser = { uid: 'u1', email: 'ana@test.com', displayName: 'Ana', role: 'customer' }

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>

describe('useAuth (renderHook aislado con AuthProvider)', () => {
  beforeEach(() => {
    // vitest.config tiene restoreMocks: las implementaciones se definen en cada test
    vi.mocked(subscribeToAuthChanges).mockImplementation((callback) => {
      emitAuth = callback
      return unsubscribe
    })
    vi.mocked(getUserProfile).mockReset()
    vi.mocked(createCustomerProfile).mockReset()
    vi.mocked(logoutUser).mockReset().mockResolvedValue(undefined)
    vi.mocked(loginWithEmail).mockReset().mockResolvedValue(undefined)
    unsubscribe.mockReset()
  })

  it('arranca en loading y sin usuario hasta que Firebase responde', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current.loading).toBe(true)
    expect(result.current.user).toBeNull()

    await act(async () => {
      emitAuth(null)
    })
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.user).toBeNull()
  })

  it('con sesión, carga el perfil de Firestore (con rol)', async () => {
    vi.mocked(getUserProfile).mockResolvedValue({ ...profile, role: 'admin' })
    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      emitAuth(identity)
    })
    await waitFor(() => expect(result.current.user?.role).toBe('admin'))
    expect(result.current.loading).toBe(false)
  })

  it('si el perfil no existe (registro nuevo), lo crea como customer', async () => {
    vi.mocked(getUserProfile).mockResolvedValue(null)
    vi.mocked(createCustomerProfile).mockResolvedValue(profile)
    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      emitAuth(identity)
    })
    await waitFor(() => expect(result.current.user).toEqual(profile))
    expect(createCustomerProfile).toHaveBeenCalledWith(identity, 'ana') // nombre derivado del email
  })

  it('si no se puede leer el perfil, no asume permisos: cierra sesión y muestra error', async () => {
    vi.mocked(getUserProfile).mockRejectedValue(new Error('permission-denied'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      emitAuth(identity)
    })
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current.user).toBeNull()
    expect(logoutUser).toHaveBeenCalled()
  })

  it('login NO cambia el usuario directamente: espera al listener (única fuente de verdad)', async () => {
    vi.mocked(getUserProfile).mockResolvedValue(profile)
    const { result } = renderHook(() => useAuth(), { wrapper })
    await act(async () => {
      emitAuth(null)
    })
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(() => result.current.login('  ana@test.com ', 'secreto'))
    expect(loginWithEmail).toHaveBeenCalledWith('ana@test.com', 'secreto') // email recortado
    expect(result.current.user).toBeNull() // todavía no: Firebase no emitió

    await act(async () => {
      emitAuth(identity)
    })
    await waitFor(() => expect(result.current.user).toEqual(profile))
  })

  it('al desmontar, cancela la suscripción (cleanup del useEffect)', () => {
    const { unmount } = renderHook(() => useAuth(), { wrapper })
    unmount()
    expect(unsubscribe).toHaveBeenCalledTimes(1)
  })

  // Va último: el render que lanza a propósito deja a React en un estado que afecta al test siguiente.
  it('fuera del provider lanza un error claro (guard)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const silence = (event: ErrorEvent) => event.preventDefault() // jsdom reporta el error esperado
    window.addEventListener('error', silence)
    expect(() => renderHook(() => useAuth())).toThrow('useAuth debe usarse dentro de <AuthProvider>')
    window.removeEventListener('error', silence)
  })
})
