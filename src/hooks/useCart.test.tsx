import type { ReactNode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useCart } from './useCart'
import { CartProvider } from '../contexts/cart/CartProvider'
import { AuthContext } from '../contexts/auth/authContext'
import { CART_STORAGE_KEY } from '../contexts/cart/cartStorage'
import { customerFixture, productFixture } from '../test/fixtures'
import type { AppUser, AuthContextValue } from '../types/auth'

// Mock de Auth: el CartProvider usa useAuth(), pero el test NO debe depender de Firebase.
// Inyectamos un valor fijo directamente en el AuthContext.
function authValue(user: AppUser | null): AuthContextValue {
  return {
    user,
    loading: false,
    error: null,
    signup: vi.fn(),
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    logout: vi.fn(),
  }
}

function renderCart(user: AppUser | null = customerFixture) {
  let currentUser = user
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={authValue(currentUser)}>
      <CartProvider>{children}</CartProvider>
    </AuthContext.Provider>
  )
  const utils = renderHook(() => useCart(), { wrapper })
  return {
    ...utils,
    setUser(next: AppUser | null) {
      currentUser = next
      utils.rerender()
    },
  }
}

describe('useCart', () => {
  it('lanza un error claro si se usa fuera de <CartProvider> (guard)', () => {
    // React y jsdom reportan el error esperado por consola: se silencia solo en este test.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const silence = (event: ErrorEvent) => event.preventDefault()
    window.addEventListener('error', silence)
    expect(() => renderHook(() => useCart())).toThrow('useCart debe usarse dentro de <CartProvider>')
    window.removeEventListener('error', silence)
  })

  it('agrega, actualiza y elimina productos con total e itemCount derivados', () => {
    const { result } = renderCart()

    act(() => result.current.addItem(productFixture({ id: 'a', price: 1000 })))
    act(() => result.current.addItem(productFixture({ id: 'b', price: 500 })))
    act(() => result.current.updateQuantity('a', 3))

    expect(result.current.itemCount).toBe(4)
    expect(result.current.total).toBe(3500)
    expect(result.current.getQuantity('a')).toBe(3)

    act(() => result.current.removeItem('a'))
    expect(result.current.items.map((i) => i.product.id)).toEqual(['b'])
    expect(result.current.total).toBe(500)
  })

  it('persiste en localStorage y se recupera al volver a montar (simula recargar la página)', () => {
    const first = renderCart()
    act(() => first.result.current.addItem(productFixture({ price: 2000 })))
    first.unmount()

    expect(localStorage.getItem(CART_STORAGE_KEY)).toContain('Remera Dry Fit')

    const second = renderCart()
    expect(second.result.current.itemCount).toBe(1)
    expect(second.result.current.total).toBe(2000)
  })

  it('vacía el carrito al cerrar sesión (compu compartida)', () => {
    const { result, setUser } = renderCart(customerFixture)
    act(() => result.current.addItem(productFixture()))
    expect(result.current.itemCount).toBe(1)

    act(() => setUser(null))

    expect(result.current.itemCount).toBe(0)
  })

  it('NO vacía el carrito de un visitante que todavía no inició sesión', () => {
    const { result, setUser } = renderCart(null)
    act(() => result.current.addItem(productFixture()))

    act(() => setUser(customerFixture)) // inicia sesión

    expect(result.current.itemCount).toBe(1)
  })
})
