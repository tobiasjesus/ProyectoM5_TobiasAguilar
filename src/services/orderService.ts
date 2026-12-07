import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import { orderConverter } from './converters/orderConverter'
import { calculateOrderTotal } from '../utils/checkout'
import type { AppUser } from '../types/auth'
import type { Order, OrderItemSnapshot } from '../types/order'

const ordersCollection = collection(db, 'orders')
const ordersRef = ordersCollection.withConverter(orderConverter)

// Genera el id ANTES de escribir (no consulta al servidor). La página lo guarda y lo
// reutiliza si el usuario reintenta: así un reintento nunca crea una segunda orden.
export function newOrderId(): string {
  return doc(ordersCollection).id
}

export interface CreateOrderInput {
  orderId: string
  user: AppUser
  items: OrderItemSnapshot[]
}

// Crea la orden en estado 'pending'. Idempotente por orderId:
// si la orden ya existe (un intento anterior sí llegó al servidor), no la duplica.
export async function createOrder({ orderId, user, items }: CreateOrderInput): Promise<string> {
  // Validación de entrada antes de escribir (las reglas validan de nuevo en el servidor).
  if (!user.uid) throw new Error('Usuario inválido.')
  if (items.length === 0) throw new Error('El carrito está vacío.')
  if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity <= 0 || i.priceAtPurchase <= 0)) {
    throw new Error('El carrito tiene datos inválidos.')
  }
  const total = calculateOrderTotal(items)
  if (total <= 0) throw new Error('El total de la orden es inválido.')

  const orderDoc = doc(ordersCollection, orderId)
  const existing = await getDoc(orderDoc)
  if (existing.exists()) return orderId

  await setDoc(orderDoc, {
    userId: user.uid,
    userEmail: user.email,
    items,
    total,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return orderId
}

// Historial del usuario, más nuevas primero.
// Índice compuesto: orders (userId ASC, createdAt DESC) — ver firestore.indexes.json.
// El where(userId) es OBLIGATORIO: las reglas rechazan una consulta que podría traer órdenes ajenas.
export async function getOrdersByUser(uid: string): Promise<Order[]> {
  const snapshot = await getDocs(
    query(ordersRef, where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(50)),
  )
  return snapshot.docs.map((d) => d.data())
}

// null si no existe. Si es de otro usuario, las reglas responden permission-denied.
export async function getOrderById(orderId: string): Promise<Order | null> {
  const snapshot = await getDoc(doc(ordersRef, orderId))
  return snapshot.exists() ? snapshot.data() : null
}
