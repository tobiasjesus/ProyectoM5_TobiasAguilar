import { useEffect, useState } from 'react'
import { subscribeToOrders } from '../services/orderService'
import type { Order, OrderStatus } from '../types/order'

type OrdersState =
  | { status: 'loading' }
  | { status: 'error'; error: unknown }
  | { status: 'success'; orders: Order[] }

interface StoredResult {
  filter: OrderStatus | undefined
  state: OrdersState
}

// Mantiene una suscripción en tiempo real a las órdenes (filtradas o no).
// Al cambiar el filtro, el cleanup cierra la suscripción anterior y se abre otra.
export function useAdminOrders(filter: OrderStatus | undefined): OrdersState {
  const [result, setResult] = useState<StoredResult | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeToOrders(
      filter,
      (orders) => setResult({ filter, state: { status: 'success', orders } }),
      (error) => {
        console.error('[useAdminOrders] Error en la suscripción', error)
        setResult({ filter, state: { status: 'error', error } })
      },
    )
    return unsubscribe
  }, [filter])

  // Si el resultado guardado es de otro filtro, todavía está cargando el nuevo.
  return result && result.filter === filter ? result.state : { status: 'loading' }
}
