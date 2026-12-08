// Estados definidos por la consigna. El array "as const" es la fuente de verdad del tipo.
export const ORDER_STATUSES = ['pending', 'processing', 'completed', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  processing: 'En preparación',
  completed: 'Completada',
  cancelled: 'Cancelada',
}

// Máquina de estados: desde cada estado, a cuáles se puede pasar.
// "completed" y "cancelled" son finales. Las reglas de Firestore aplican la misma tabla.
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value)
}

// "Foto" del producto en el momento de la compra (desnormalización):
// si el producto cambia de precio o se borra, el historial de la orden no cambia.
export interface OrderItemSnapshot {
  productId: string
  name: string
  priceAtPurchase: number
  quantity: number
}

export interface Order {
  id: string
  userId: string // dueño de la orden (lo usan las queries y las reglas de seguridad)
  userEmail: string // para que el admin identifique al cliente sin consultar users/
  items: OrderItemSnapshot[] // nunca vacío
  // Ids planos de los productos (órdenes creadas desde EC3). Las reglas de reviews lo usan
  // como prueba de compra; las órdenes viejas no lo tienen.
  productIds?: string[]
  total: number // = suma de priceAtPurchase * quantity
  status: OrderStatus
  createdAt: Date // serverTimestamp() al crear
  updatedAt: Date // serverTimestamp() al crear y en cada cambio de estado
}
