import { useCallback, useEffect, useState } from 'react'
import { subscribeToOrders } from '../services/orderService'
import type { Order, OrderStatus } from '../types/order'

type OrdersState =
  | { status: 'loading' }
  | { status: 'error'; error: unknown }
  | { status: 'success'; orders: Order[] }

interface StoredResult {
  filter: OrderStatus | undefined
  attempt: number
  state: OrdersState
}

// Mantiene una suscripción en tiempo real a las órdenes (filtradas o no).
// Al cambiar el filtro, el cleanup cierra la suscripción anterior y se abre otra.
// Si la suscripción falla (red, índice compilando), Firestore la cierra: retry() abre una nueva.
export function useAdminOrders(filter: OrderStatus | undefined) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<StoredResult | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeToOrders(
      filter,
      (orders) => setResult({ filter, attempt, state: { status: 'success', orders } }),
      (error) => {
        console.error('[useAdminOrders] Error en la suscripción', error)
        setResult({ filter, attempt, state: { status: 'error', error } })
      },
    )
    return unsubscribe
  }, [filter, attempt])

  // Si el resultado guardado es de otro filtro/intento, todavía está cargando el nuevo.
  const state: OrdersState =
    result && result.filter === filter && result.attempt === attempt ? result.state : { status: 'loading' }
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { state, retry }
}
