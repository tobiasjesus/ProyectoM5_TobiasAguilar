import {
  Timestamp,
  type DocumentData,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
  type SnapshotOptions,
} from 'firebase/firestore'
import { isRating, type Review } from '../../types/review'

// Solo lectura (la escritura usa serverTimestamp en reviewService).
export const reviewConverter: FirestoreDataConverter<Review> = {
  toFirestore(): DocumentData {
    throw new Error('[reviewConverter] Las reseñas se escriben desde reviewService.')
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options?: SnapshotOptions): Review {
    const data = snapshot.data({ ...options, serverTimestamps: 'estimate' })
    const productId = snapshot.ref.parent.parent?.id // products/{productId}/reviews/{uid}
    const valid =
      typeof productId === 'string' &&
      typeof data.userId === 'string' &&
      typeof data.userName === 'string' &&
      isRating(data.rating) &&
      typeof data.comment === 'string' &&
      data.createdAt instanceof Timestamp &&
      data.updatedAt instanceof Timestamp
    if (!valid) throw new Error(`[reviewConverter] Reseña inválida: ${snapshot.ref.path}`)
    return {
      id: snapshot.id,
      productId: productId as string,
      userId: data.userId,
      userName: data.userName,
      rating: data.rating,
      comment: data.comment,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    }
  },
}
