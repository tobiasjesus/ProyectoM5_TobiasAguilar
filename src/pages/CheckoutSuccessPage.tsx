import { Link, useParams } from 'react-router-dom'
import { formatOrderNumber } from '../utils/format'

export function CheckoutSuccessPage() {
  const { orderId = '' } = useParams<{ orderId: string }>()
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-4 py-10 text-center">
      <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-brand-500 text-3xl font-bold text-ink">
        ✓
      </span>
      <h1 className="text-2xl font-bold">¡Gracias por tu compra!</h1>
      <p className="text-neutral-700">
        Registramos tu orden <strong>{formatOrderNumber(orderId)}</strong>. Está <strong>pendiente</strong>: te
        vamos a avisar los cambios de estado en "Mis órdenes".
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link to={`/orders/${orderId}`} className="rounded-md bg-brand-500 px-5 py-2.5 font-semibold text-ink hover:bg-brand-400">
          Ver mi orden
        </Link>
        <Link to="/products" className="rounded-md border border-ink px-5 py-2.5 font-semibold hover:bg-neutral-100">
          Seguir comprando
        </Link>
      </div>
    </section>
  )
}
