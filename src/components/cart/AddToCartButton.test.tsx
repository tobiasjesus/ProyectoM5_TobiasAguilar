import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AddToCartButton } from './AddToCartButton'
import { CartProvider } from '../../contexts/cart/CartProvider'
import { AuthContext } from '../../contexts/auth/authContext'
import { customerFixture, productFixture } from '../../test/fixtures'
import type { AuthContextValue } from '../../types/auth'

const auth: AuthContextValue = {
  user: customerFixture,
  loading: false,
  error: null,
  signup: vi.fn(),
  login: vi.fn(),
  loginWithGoogle: vi.fn(),
  logout: vi.fn(),
}

// Wrapper con los providers que el componente necesita (router + auth mockeado + carrito real).
function Providers({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <AuthContext.Provider value={auth}>
        <CartProvider>{children}</CartProvider>
      </AuthContext.Provider>
    </MemoryRouter>
  )
}

describe('<AddToCartButton />', () => {
  it('agrega el producto y avisa cuántas unidades hay en el carrito', async () => {
    const user = userEvent.setup()
    render(<AddToCartButton product={productFixture({ stock: 5 })} />, { wrapper: Providers })

    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }))

    expect(screen.getByText(/Tenés 1 unidad en el carrito/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver carrito' })).toHaveAttribute('href', '/cart')
  })

  it('se deshabilita al llegar al stock disponible', async () => {
    const user = userEvent.setup()
    render(<AddToCartButton product={productFixture({ stock: 2 })} />, { wrapper: Providers })

    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }))

    expect(screen.getByRole('button', { name: 'Máximo en el carrito' })).toBeDisabled()
  })

  it('muestra "Sin stock" deshabilitado si no hay unidades', () => {
    render(<AddToCartButton product={productFixture({ stock: 0 })} />, { wrapper: Providers })
    expect(screen.getByRole('button', { name: 'Sin stock' })).toBeDisabled()
  })
})
