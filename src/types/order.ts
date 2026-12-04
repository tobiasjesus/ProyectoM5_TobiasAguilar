// Estados definidos por la consigna (las lectures usan otros; se eligieron estos).
export const ORDER_STATUSES = ['pending', 'processing', 'completed', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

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
  total: number // = suma de priceAtPurchase * quantity
  status: OrderStatus
  createdAt: Date // serverTimestamp() al crear
  updatedAt?: Date // se completa cuando el admin cambia el estado
}
