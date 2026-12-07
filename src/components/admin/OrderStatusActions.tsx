import { useState } from 'react'
import { ORDER_STATUS_LABELS, ORDER_STATUS_TRANSITIONS, type OrderStatus } from '../../types/order'
import { Button } from '../ui/Button'

const ACTION_LABELS: Record<OrderStatus, string> = {
  pending: 'Volver a pendiente', // no se usa (ninguna transición vuelve a pending)
  processing: 'Preparar',
  completed: 'Completar',
  cancelled: 'Cancelar',
}

interface OrderStatusActionsProps {
  orderNumber: string
  status: OrderStatus
  onChange: (next: OrderStatus) => Promise<void>
}

// Muestra SOLO las transiciones válidas desde el estado actual (máquina de estados).
// Cancelar es definitivo: pide confirmación en dos pasos.
export function OrderStatusActions({ orderNumber, status, onChange }: OrderStatusActionsProps) {
  const [pending, setPending] = useState<OrderStatus | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const next = ORDER_STATUS_TRANSITIONS[status]

  if (next.length === 0) return <span className="text-xs text-neutral-500">Estado final</span>

  async function apply(target: OrderStatus) {
    setPending(target)
    try {
      await onChange(target)
    } finally {
      setPending(null)
      setConfirmCancel(false)
    }
  }

  if (confirmCancel) {
    return (
      <div className="flex items-center justify-end gap-2">
        <span className="text-xs font-semibold text-red-700">¿Cancelar la orden?</span>
        <Button variant="danger" size="sm" isLoading={pending === 'cancelled'} loadingText="…" onClick={() => void apply('cancelled')}>
          Sí, cancelar
        </Button>
        <Button variant="ghost" size="sm" disabled={pending !== null} onClick={() => setConfirmCancel(false)}>
          No
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {next.map((target) =>
        target === 'cancelled' ? (
          <Button
            key={target}
            variant="ghost"
            size="sm"
            className="text-red-700"
            disabled={pending !== null}
            onClick={() => setConfirmCancel(true)}
            aria-label={`Cancelar la orden ${orderNumber}`}
          >
            {ACTION_LABELS[target]}
          </Button>
        ) : (
          <Button
            key={target}
            variant="secondary"
            size="sm"
            isLoading={pending === target}
            loadingText="Guardando…"
            disabled={pending !== null}
            onClick={() => void apply(target)}
            aria-label={`Pasar la orden ${orderNumber} a ${ORDER_STATUS_LABELS[target]}`}
          >
            {ACTION_LABELS[target]}
          </Button>
        ),
      )}
    </div>
  )
}
