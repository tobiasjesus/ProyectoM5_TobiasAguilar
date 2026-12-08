import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProductReviews } from './ProductReviews'
import { AuthContext } from '../../contexts/auth/authContext'
import { adminFixture, customerFixture } from '../../test/fixtures'
import type { AppUser, AuthContextValue } from '../../types/auth'
import type { Review, ReviewsContext } from '../../types/review'

vi.mock('../../services/reviewService', () => ({
  getReviewsContext: vi.fn(),
  createReview: vi.fn(),
  updateReview: vi.fn(),
  deleteReview: vi.fn(),
}))
import { createReview, deleteReview, getReviewsContext } from '../../services/reviewService'

function auth(user: AppUser | null): AuthContextValue {
  return { user, loading: false, error: null, signup: vi.fn(), login: vi.fn(), loginWithGoogle: vi.fn(), logout: vi.fn() }
}

const review: Review = {
  id: 'uid-otro',
  productId: 'p1',
  userId: 'uid-otro',
  userName: 'Ana',
  rating: 4,
  comment: 'Muy buena calidad',
  createdAt: new Date('2026-12-05T10:00:00Z'),
  updatedAt: new Date('2026-12-05T10:00:00Z'),
}

function context(overrides: Partial<ReviewsContext> = {}): ReviewsContext {
  return { reviews: [], summary: { average: null, count: 0 }, myReview: null, purchaseOrderId: null, ...overrides }
}

function renderReviews(user: AppUser | null) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={auth(user)}>
        <ProductReviews productId="p1" />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('<ProductReviews />', () => {
  beforeEach(() => {
    vi.mocked(getReviewsContext).mockReset()
    vi.mocked(createReview).mockReset().mockResolvedValue(undefined)
    vi.mocked(deleteReview).mockReset().mockResolvedValue(undefined)
  })

  it('sin reseñas muestra "Sin reseñas todavía" y a un visitante le pide iniciar sesión', async () => {
    vi.mocked(getReviewsContext).mockResolvedValue(context())
    renderReviews(null)
    expect(await screen.findByText('Sin reseñas todavía')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Iniciá sesión' })).toBeInTheDocument()
  })

  it('muestra el promedio, la cantidad y las reseñas', async () => {
    vi.mocked(getReviewsContext).mockResolvedValue(context({ reviews: [review], summary: { average: 4, count: 1 } }))
    renderReviews(null)
    expect(await screen.findByText('(1 reseña)')).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: '4 de 5 estrellas' }).length).toBeGreaterThan(0)
    expect(screen.getByText('Muy buena calidad')).toBeInTheDocument()
  })

  it('si el usuario no compró el producto, no muestra el formulario', async () => {
    vi.mocked(getReviewsContext).mockResolvedValue(context())
    renderReviews(customerFixture)
    expect(await screen.findByText(/Solo quienes compraron/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publicar reseña' })).not.toBeInTheDocument()
  })

  it('quien compró puede publicar: valida y envía con la orden como prueba de compra', async () => {
    const user = userEvent.setup()
    vi.mocked(getReviewsContext).mockResolvedValue(context({ purchaseOrderId: 'order-1' }))
    renderReviews(customerFixture)

    await user.click(await screen.findByRole('button', { name: 'Publicar reseña' }))
    expect(screen.getByText('Elegí una puntuación de 1 a 5 estrellas.')).toBeInTheDocument()
    expect(createReview).not.toHaveBeenCalled()

    await user.click(screen.getByLabelText(/5 estrellas/))
    await user.type(screen.getByLabelText('Tu comentario'), 'Excelente producto')
    await user.click(screen.getByRole('button', { name: 'Publicar reseña' }))

    expect(createReview).toHaveBeenCalledWith('p1', customerFixture, 'order-1', { rating: 5, comment: 'Excelente producto' })
    expect(getReviewsContext).toHaveBeenCalledTimes(2) // recarga después de publicar
  })

  it('el admin puede eliminar reseñas ajenas (moderación) con confirmación', async () => {
    const user = userEvent.setup()
    vi.mocked(getReviewsContext).mockResolvedValue(context({ reviews: [review], summary: { average: 4, count: 1 } }))
    renderReviews(adminFixture)

    await user.click(await screen.findByRole('button', { name: 'Eliminar' }))
    await user.click(screen.getByRole('button', { name: 'Sí, eliminar' }))

    expect(deleteReview).toHaveBeenCalledWith('p1', 'uid-otro')
  })

  it('un customer no ve "Eliminar" en reseñas de otros', async () => {
    vi.mocked(getReviewsContext).mockResolvedValue(context({ reviews: [review], summary: { average: 4, count: 1 } }))
    renderReviews(customerFixture)
    await screen.findByText('Muy buena calidad')
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
  })
})
