// Extra credit 3 (Reviews y ratings).
// Se guarda en la subcolección products/{productId}/reviews/{uid}:
// usar el uid como id del documento garantiza UNA reseña por usuario y producto.
export const RATINGS = [1, 2, 3, 4, 5] as const
export type Rating = (typeof RATINGS)[number]

export function isRating(value: unknown): value is Rating {
  return typeof value === 'number' && (RATINGS as readonly number[]).includes(value)
}

export interface Review {
  id: string // = uid del autor
  productId: string
  userId: string
  userName: string
  rating: Rating
  comment: string
  createdAt: Date
  updatedAt: Date
}

export interface ReviewSummary {
  average: number | null // null = sin reseñas (no se inventa un valor)
  count: number
}

// Todo lo que necesita la sección de reseñas del detalle, en una sola carga.
export interface ReviewsContext {
  reviews: Review[]
  summary: ReviewSummary
  myReview: Review | null // la reseña del usuario logueado, si ya escribió una
  purchaseOrderId: string | null // una orden (no cancelada) del usuario que incluye el producto
}
