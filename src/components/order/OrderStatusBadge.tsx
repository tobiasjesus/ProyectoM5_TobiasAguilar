import { ORDER_STATUS_LABELS, type OrderStatus } from '../../types/order'

// Record<OrderStatus, ...>: si se agrega un estado nuevo, TS obliga a darle un estilo.
const STATUS_CLASSES: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-900',
  processing: 'bg-blue-100 text-blue-900',
  completed: 'bg-green-100 text-green-900',
  cancelled: 'bg-neutral-200 text-neutral-800',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASSES[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  )
}
