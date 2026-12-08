import {
  Timestamp,
  type DocumentData,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
  type SnapshotOptions,
} from 'firebase/firestore'
import { isOrderStatus, type Order, type OrderItemSnapshot } from '../../types/order'

function isOrderItem(value: unknown): value is OrderItemSnapshot {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.productId === 'string' &&
    typeof item.name === 'string' &&
    typeof item.priceAtPurchase === 'number' &&
    typeof item.quantity === 'number'
  )
}

// Solo LECTURA: Timestamp → Date y validación del contrato. La escritura la arma
// orderService a mano porque usa serverTimestamp() (que no es una Date todavía).
export const orderConverter: FirestoreDataConverter<Order> = {
  toFirestore(): DocumentData {
    throw new Error('[orderConverter] Las órdenes se escriben desde orderService (sin converter).')
  },

  fromFirestore(snapshot: QueryDocumentSnapshot, options?: SnapshotOptions): Order {
    // 'estimate': justo después de crear la orden, el serverTimestamp todavía no volvió
    // del servidor; en vez de null usamos la hora estimada local.
    const data = snapshot.data({ ...options, serverTimestamps: 'estimate' })
    const valid =
      typeof data.userId === 'string' &&
      typeof data.userEmail === 'string' &&
      Array.isArray(data.items) &&
      data.items.every(isOrderItem) &&
      typeof data.total === 'number' &&
      isOrderStatus(data.status) &&
      data.createdAt instanceof Timestamp &&
      data.updatedAt instanceof Timestamp

    if (!valid) throw new Error(`[orderConverter] Documento inválido o incompleto: orders/${snapshot.id}`)

    return {
      id: snapshot.id,
      userId: data.userId,
      userEmail: data.userEmail,
      items: data.items,
      ...(Array.isArray(data.productIds) && data.productIds.every((id: unknown) => typeof id === 'string')
        ? { productIds: data.productIds as string[] }
        : {}),
      total: data.total,
      status: data.status,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    }
  },
}
