import {
  average,
  collection,
  count,
  deleteDoc,
  doc,
  getAggregateFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { db } from './firebase'
import { reviewConverter } from './converters/reviewConverter'
import { getOrdersByUser } from './orderService'
import type { AppUser } from '../types/auth'
import type { Order } from '../types/order'
import type { Rating, Review, ReviewsContext, ReviewSummary } from '../types/review'

const reviewsCollection = (productId: string) => collection(db, 'products', productId, 'reviews')
const reviewsRef = (productId: string) => reviewsCollection(productId).withConverter(reviewConverter)

// Promedio y cantidad calculados EN EL SERVIDOR (aggregation query):
// no se descargan todas las reseñas para sumar en el navegador.
export async function getReviewSummary(productId: string): Promise<ReviewSummary> {
  const snapshot = await getAggregateFromServer(reviewsCollection(productId), {
    average: average('rating'),
    count: count(),
  })
  const { average: avg, count: total } = snapshot.data()
  return { average: total > 0 && avg !== null ? Math.round(avg * 10) / 10 : null, count: total }
}

export async function getLatestReviews(productId: string, max = 20): Promise<Review[]> {
  const snapshot = await getDocs(query(reviewsRef(productId), orderBy('createdAt', 'desc'), limit(max)))
  return snapshot.docs.map((d) => d.data())
}

async function getMyReview(productId: string, uid: string): Promise<Review | null> {
  const snapshot = await getDoc(doc(reviewsRef(productId), uid))
  return snapshot.exists() ? snapshot.data() : null
}

// Busca una orden del usuario (no cancelada) que incluya el producto: es la "prueba de compra"
// que exigen las reglas para crear la reseña. Se usa el MISMO criterio que las reglas
// (productIds), para no mostrar un formulario que después Firestore rechazaría.
export function findPurchaseOrder(orders: Order[], productId: string): Order | undefined {
  return orders.find((o) => o.status !== 'cancelled' && (o.productIds ?? []).includes(productId))
}

async function findPurchaseOrderId(productId: string, uid: string): Promise<string | null> {
  const order = findPurchaseOrder(await getOrdersByUser(uid), productId)
  return order?.id ?? null
}

export async function getReviewsContext(productId: string, user: AppUser | null): Promise<ReviewsContext> {
  const [reviews, summary, myReview, purchaseOrderId] = await Promise.all([
    getLatestReviews(productId),
    getReviewSummary(productId),
    user ? getMyReview(productId, user.uid) : Promise.resolve(null),
    user ? findPurchaseOrderId(productId, user.uid) : Promise.resolve(null),
  ])
  return { reviews, summary, myReview, purchaseOrderId }
}

export interface ReviewInput {
  rating: Rating
  comment: string
}

export async function createReview(productId: string, user: AppUser, orderId: string, input: ReviewInput): Promise<void> {
  await setDoc(doc(reviewsCollection(productId), user.uid), {
    userId: user.uid,
    userName: user.displayName,
    rating: input.rating,
    comment: input.comment.trim(),
    orderId, // las reglas lo usan para verificar la compra
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateReview(productId: string, uid: string, input: ReviewInput): Promise<void> {
  await updateDoc(doc(reviewsCollection(productId), uid), {
    rating: input.rating,
    comment: input.comment.trim(),
    updatedAt: serverTimestamp(),
  })
}

// El autor borra la suya; el admin puede borrar cualquiera (moderación).
export async function deleteReview(productId: string, reviewerUid: string): Promise<void> {
  await deleteDoc(doc(reviewsCollection(productId), reviewerUid))
}
