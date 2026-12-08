import { Fragment, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAdminOrders } from '../../hooks/useAdminOrders'
import { updateOrderStatus } from '../../services/orderService'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import { formatDate, formatOrderNumber, formatPrice } from '../../utils/format'
import { isOrderStatus, ORDER_STATUS_LABELS, ORDER_STATUSES, type Order, type OrderStatus } from '../../types/order'
import { OrderStatusBadge } from '../../components/order/OrderStatusBadge'
import { OrderItemsTable } from '../../components/order/OrderItemsTable'
import { OrderStatusActions } from '../../components/admin/OrderStatusActions'
import { LoadingState } from '../../components/feedback/LoadingState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { EmptyState } from '../../components/feedback/EmptyState'
import { Alert } from '../../components/ui/Alert'

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
    active ? 'border-brand-500 bg-brand-500 text-ink' : 'border-neutral-300 bg-white hover:border-ink'
  }`

function OrderRow({ order, onError }: { order: Order; onError: (message: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const units = order.items.reduce((acc, item) => acc + item.quantity, 0)
  const number = formatOrderNumber(order.id)
  const detailId = `order-items-${order.id}`

  async function handleChange(next: OrderStatus) {
    try {
      await updateOrderStatus(order.id, next)
      // No hace falta actualizar la lista a mano: onSnapshot trae el cambio solo.
    } catch (err: unknown) {
      console.error('[AdminOrdersPage] Error al cambiar el estado', err)
      onError(`${number}: ${getFirestoreErrorMessage(err, 'No se pudo cambiar el estado.')}`)
    }
  }

  return (
    <Fragment>
      <tr className="border-t border-neutral-200 align-middle">
        <th scope="row" className="px-3 py-3 text-left">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls={detailId}
            className="whitespace-nowrap font-semibold hover:text-brand-700 hover:underline"
          >
            <span aria-hidden="true">{expanded ? '▾' : '▸'}</span> {number}
          </button>
        </th>
        <td className="px-3 py-3 text-neutral-600">{formatDate(order.createdAt)}</td>
        <td className="max-w-48 truncate px-3 py-3" title={order.userEmail}>{order.userEmail}</td>
        <td className="px-3 py-3 text-right">{units}</td>
        <td className="px-3 py-3 text-right font-semibold">{formatPrice(order.total)}</td>
        <td className="px-3 py-3"><OrderStatusBadge status={order.status} /></td>
        <td className="px-3 py-3">
          <OrderStatusActions orderNumber={number} status={order.status} onChange={handleChange} />
        </td>
      </tr>
      {expanded && (
        <tr id={detailId} className="bg-neutral-50">
          <td colSpan={7} className="px-3 py-3">
            <OrderItemsTable items={order.items} total={order.total} />
          </td>
        </tr>
      )}
    </Fragment>
  )
}

export function AdminOrdersPage() {
  // El filtro vive en la URL (?status=pending): se puede compartir y funciona el botón Atrás.
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get('status')
  const filter: OrderStatus | undefined = isOrderStatus(raw) ? raw : undefined
  const { state, retry } = useAdminOrders(filter)
  const [actionError, setActionError] = useState<string | null>(null)

  function selectFilter(next: OrderStatus | undefined) {
    setActionError(null)
    setSearchParams(next ? { status: next } : {})
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Órdenes</h1>
        <span className="flex items-center gap-2 text-sm text-neutral-600">
          <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-green-600" />
          Actualización en tiempo real
        </span>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        <button type="button" className={chipClass(!filter)} aria-pressed={!filter} onClick={() => selectFilter(undefined)}>
          Todas
        </button>
        {ORDER_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            className={chipClass(filter === status)}
            aria-pressed={filter === status}
            onClick={() => selectFilter(status)}
          >
            {ORDER_STATUS_LABELS[status]}
          </button>
        ))}
      </div>

      {actionError && <Alert>{actionError}</Alert>}

      {state.status === 'loading' && <LoadingState message="Cargando órdenes…" />}
      {state.status === 'error' && (
        <ErrorState message={getFirestoreErrorMessage(state.error, 'No pudimos cargar las órdenes.')} onRetry={retry} />
      )}
      {state.status === 'success' && state.orders.length === 0 && (
        <EmptyState title={filter ? `No hay órdenes "${ORDER_STATUS_LABELS[filter]}"` : 'Todavía no hay órdenes'} />
      )}
      {state.status === 'success' && state.orders.length > 0 && (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full min-w-[820px] text-sm">
            <caption className="sr-only">Órdenes de la tienda</caption>
            <thead className="bg-neutral-50 text-left text-neutral-600">
              <tr>
                <th scope="col" className="px-3 py-3 font-semibold">Orden</th>
                <th scope="col" className="px-3 py-3 font-semibold">Fecha</th>
                <th scope="col" className="px-3 py-3 font-semibold">Cliente</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Unid.</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Total</th>
                <th scope="col" className="px-3 py-3 font-semibold">Estado</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {state.orders.map((order) => (
                <OrderRow key={order.id} order={order} onError={setActionError} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
