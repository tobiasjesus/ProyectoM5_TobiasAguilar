import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAsync } from '../hooks/useAsync'
import { getOrderById } from '../services/orderService'
import { getFirestoreErrorMessage } from '../utils/firestoreErrors'
import { formatDate, formatOrderNumber } from '../utils/format'
import { OrderStatusBadge } from '../components/order/OrderStatusBadge'
import { OrderItemsTable } from '../components/order/OrderItemsTable'
import { LoadingState } from '../components/feedback/LoadingState'
import { ErrorState } from '../components/feedback/ErrorState'
import { EmptyState } from '../components/feedback/EmptyState'

function isPermissionDenied(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'permission-denied'
}

export function OrderDetailPage() {
  const { orderId = '' } = useParams<{ orderId: string }>()
  const load = useCallback(() => getOrderById(orderId), [orderId])
  const { state, retry } = useAsync(load)

  const backLink = (
    <Link to="/orders" className="text-sm font-semibold text-brand-700 hover:underline">
      ← Volver a mis órdenes
    </Link>
  )

  if (state.status === 'loading') return <LoadingState message="Cargando la orden…" />

  // Orden inexistente u orden AJENA (las reglas la rechazan): se muestra lo mismo,
  // así no se revela si un id le pertenece a otra persona.
  if ((state.status === 'success' && !state.data) || (state.status === 'error' && isPermissionDenied(state.error))) {
    return <EmptyState title="Orden no encontrada" description="Revisá el enlace o buscala en tu historial." action={backLink} />
  }
  if (state.status === 'error') {
    return <ErrorState message={getFirestoreErrorMessage(state.error, 'No pudimos cargar la orden.')} onRetry={retry} />
  }

  const order = state.data
  if (!order) return null // inalcanzable: ya se cubrió arriba (TypeScript necesita el chequeo)

  return (
    <section className="flex flex-col gap-6">
      {backLink}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Orden {formatOrderNumber(order.id)}</h1>
          <p className="text-neutral-600">Realizada el {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <OrderStatusBadge status={order.status} />
          {order.updatedAt.getTime() !== order.createdAt.getTime() && (
            <p className="text-xs text-neutral-500">Actualizada el {formatDate(order.updatedAt)}</p>
          )}
        </div>
      </div>
      <OrderItemsTable items={order.items} total={order.total} />
      <p className="text-sm text-neutral-600">Los precios son los del momento de la compra.</p>
    </section>
  )
}
