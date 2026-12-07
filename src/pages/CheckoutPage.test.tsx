import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CheckoutPage } from './CheckoutPage'
import { CartProvider } from '../contexts/cart/CartProvider'
import { AuthContext } from '../contexts/auth/authContext'
import { CART_STORAGE_KEY } from '../contexts/cart/cartStorage'
import { cartReducer, initialCartState } from '../contexts/cart/cartReducer'
import { customerFixture, productFixture } from '../test/fixtures'
import type { AuthContextValue } from '../types/auth'
import type { Product } from '../types/product'

// Mock de los services: el test NUNCA toca Firebase (ni siquiera lo inicializa).
vi.mock('../services/orderService', () => ({
  newOrderId: vi.fn(() => 'order-123'),
  createOrder: vi.fn(),
}))
vi.mock('../services/productService', () => ({
  getProductsByIds: vi.fn(),
}))
import { createOrder } from '../services/orderService'
import { getProductsByIds } from '../services/productService'

const auth: AuthContextValue = {
  user: customerFixture,
  loading: false,
  error: null,
  signup: vi.fn(),
  login: vi.fn(),
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
}

const product = productFixture({ id: 'p1', name: 'Remera Dry Fit', price: 1000, stock: 5 })

// Precarga el carrito en localStorage (el CartProvider lo lee al montar).
function seedCart(...products: Product[]) {
  const state = products.reduce((s, p) => cartReducer(s, { type: 'ADD_ITEM', payload: p }), initialCartState)
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: state.items }))
}

function renderCheckout() {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <AuthContext.Provider value={auth}>
        <CartProvider>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/checkout/success/:orderId" element={<p>Pantalla de éxito</p>} />
          </Routes>
        </CartProvider>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

function savedCartLength(): number {
  const raw = localStorage.getItem(CART_STORAGE_KEY)
  return raw ? (JSON.parse(raw) as { items: unknown[] }).items.length : 0
}

describe('Flujo de checkout', () => {
  beforeEach(() => {
    vi.mocked(createOrder).mockReset()
    vi.mocked(getProductsByIds).mockReset()
    vi.mocked(getProductsByIds).mockResolvedValue(new Map([[product.id, product]]))
  })

  it('crea la orden, vacía el carrito y navega a la confirmación', async () => {
    const user = userEvent.setup()
    vi.mocked(createOrder).mockResolvedValue('order-123')
    seedCart(product, product)
    renderCheckout()

    await user.click(screen.getByRole('button', { name: /confirmar compra/i }))

    expect(await screen.findByText('Pantalla de éxito')).toBeInTheDocument()
    expect(createOrder).toHaveBeenCalledWith({
      orderId: 'order-123',
      user: customerFixture,
      items: [{ productId: 'p1', name: 'Remera Dry Fit', priceAtPurchase: 1000, quantity: 2 }],
    })
    expect(savedCartLength()).toBe(0)
  })

  it('si falla, muestra el error, conserva el carrito y reintenta con el MISMO id de orden', async () => {
    const user = userEvent.setup()
    vi.mocked(createOrder).mockRejectedValueOnce({ code: 'unavailable' }).mockResolvedValueOnce('order-123')
    seedCart(product)
    renderCheckout()

    await user.click(screen.getByRole('button', { name: /confirmar compra/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/No hay conexión.*Tu carrito sigue guardado/)
    expect(savedCartLength()).toBe(1)

    await user.click(screen.getByRole('button', { name: /confirmar compra/i }))

    expect(await screen.findByText('Pantalla de éxito')).toBeInTheDocument()
    const ids = vi.mocked(createOrder).mock.calls.map(([input]) => input.orderId)
    expect(ids).toEqual(['order-123', 'order-123'])
  })

  it('un doble click no crea dos órdenes', async () => {
    const user = userEvent.setup()
    vi.mocked(createOrder).mockResolvedValue('order-123')
    seedCart(product)
    renderCheckout()

    await user.dblClick(screen.getByRole('button', { name: /confirmar compra/i }))

    await screen.findByText('Pantalla de éxito')
    expect(createOrder).toHaveBeenCalledTimes(1)
  })

  it('si el precio cambió, actualiza el carrito, avisa y NO crea la orden', async () => {
    const user = userEvent.setup()
    vi.mocked(getProductsByIds).mockResolvedValue(new Map([[product.id, { ...product, price: 1200 }]]))
    seedCart(product)
    renderCheckout()

    await user.click(screen.getByRole('button', { name: /confirmar compra/i }))

    expect(await screen.findByText(/cambió de precio/)).toBeInTheDocument()
    expect(createOrder).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /confirmar compra/i })).toHaveTextContent(/1\.200/) // total ya actualizado
  })
})
