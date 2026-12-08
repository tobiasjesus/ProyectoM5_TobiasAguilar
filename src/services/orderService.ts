import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore'
import { db } from './firebase'
import { orderConverter } from './converters/orderConverter'
import { calculateOrderTotal } from '../utils/checkout'
import type { AppUser } from '../types/auth'
import type { Order, OrderItemSnapshot, OrderStatus } from '../types/order'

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
    // Lista plana de ids: las reglas de reviews la usan para verificar que el usuario
    // compró el producto (las reglas no pueden recorrer la lista de objetos "items").
    productIds: items.map((item) => item.productId),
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

// ---------- Admin ----------
// Suscripción EN TIEMPO REAL (onSnapshot): el panel se actualiza solo cuando entra una
// orden nueva o cambia un estado, sin recargar. Devuelve la función para desuscribirse
// (el useEffect la usa como cleanup y así no quedan listeners abiertos).
// Sin filtro: orderBy(createdAt desc). Con filtro: where(status) + orderBy(createdAt desc)
// → índice compuesto orders (status ASC, createdAt DESC).
export function subscribeToOrders(
  status: OrderStatus | undefined,
  onNext: (orders: Order[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const constraints: QueryConstraint[] = []
  if (status) constraints.push(where('status', '==', status))
  constraints.push(orderBy('createdAt', 'desc'), limit(100))
  return onSnapshot(
    query(ordersRef, ...constraints),
    (snapshot) => onNext(snapshot.docs.map((d) => d.data())),
    onError,
  )
}

// Solo cambia status + updatedAt (las reglas rechazan cualquier otro campo
// y las transiciones inválidas, aunque alguien saltee la UI).
export async function updateOrderStatus(orderId: string, next: OrderStatus): Promise<void> {
  await updateDoc(doc(ordersCollection, orderId), { status: next, updatedAt: serverTimestamp() })
}

// Dashboard (admin): últimas órdenes para calcular métricas. Lectura única (no hace falta
// tiempo real para estadísticas). Solo el admin puede listar todas (reglas).
export async function getOrdersForDashboard(max = 500): Promise<Order[]> {
  const snapshot = await getDocs(query(ordersRef, orderBy('createdAt', 'desc'), limit(max)))
  return snapshot.docs.map((d) => d.data())
}
