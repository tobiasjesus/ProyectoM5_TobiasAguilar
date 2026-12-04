// Extra credit 3 (Reviews y ratings), definido desde el inicio para no rediseñar después.
// Se guarda en la subcolección products/{productId}/reviews/{uid}:
// usar el uid como id del documento garantiza UNA reseña por usuario y producto.
export type Rating = 1 | 2 | 3 | 4 | 5

export interface Review {
  id: string // = uid del autor
  productId: string
  userId: string
  userName: string
  rating: Rating
  comment: string
  createdAt: Date
}
