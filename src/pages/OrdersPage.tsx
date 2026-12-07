import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useAsync } from '../hooks/useAsync'
import { getOrdersByUser } from '../services/orderService'
import { getFirestoreErrorMessage } from '../utils/firestoreErrors'
import { formatDate, formatOrderNumber, formatPrice } from '../utils/format'
import { OrderStatusBadge } from '../components/order/OrderStatusBadge'
import { LoadingState } from '../components/feedback/LoadingState'
import { ErrorState } from '../components/feedback/ErrorState'
import { EmptyState } from '../components/feedback/EmptyState'

// Historial del usuario logueado (la ruta está protegida). Solo trae SUS órdenes:
// lo garantiza el where(userId) de la consulta Y las reglas de Firestore.
export function OrdersPage() {
  const { user } = useAuth()
  const uid = user?.uid ?? ''
  const load = useCallback(() => getOrdersByUser(uid), [uid])
  const { state, retry } = useAsync(load)

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Mis órdenes</h1>
      {state.status === 'loading' && <LoadingState message="Cargando tus órdenes…" />}
      {state.status === 'error' && (
        <ErrorState message={getFirestoreErrorMessage(state.error, 'No pudimos cargar tus órdenes.')} onRetry={retry} />
      )}
      {state.status === 'success' && state.data.length === 0 && (
        <EmptyState
          title="Todavía no hiciste compras"
          action={<Link to="/products" className="font-semibold text-brand-700 underline">Ver productos</Link>}
        />
      )}
      {state.status === 'success' && state.data.length > 0 && (
        <ul className="flex flex-col gap-3">
          {state.data.map((order) => {
            const units = order.items.reduce((acc, item) => acc + item.quantity, 0)
            return (
              <li key={order.id}>
                <Link
                  to={`/orders/${order.id}`}
                  className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-4 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-700 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col gap-1">
                    <p className="font-semibold">Orden {formatOrderNumber(order.id)}</p>
                    <p className="text-sm text-neutral-600">
                      {formatDate(order.createdAt)} · {units} {units === 1 ? 'producto' : 'productos'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <OrderStatusBadge status={order.status} />
                    <p className="text-lg font-bold">{formatPrice(order.total)}</p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
