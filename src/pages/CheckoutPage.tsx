import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { getProductsByIds } from '../services/productService'
import { createOrder, newOrderId } from '../services/orderService'
import { buildOrderItems, describeCartIssue, findCartIssues } from '../utils/checkout'
import { getFirestoreErrorMessage } from '../utils/firestoreErrors'
import { formatPrice } from '../utils/format'
import type { Product } from '../types/product'
import { OrderItemsTable } from '../components/order/OrderItemsTable'
import { EmptyState } from '../components/feedback/EmptyState'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'

// Checkout SIMULADO: no hay pasarela de pago. Confirmar = crear la orden 'pending' en Firestore.
export function CheckoutPage() {
  const { user } = useAuth()
  const { items, total, clearCart, syncProducts } = useCart()
  const navigate = useNavigate()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notices, setNotices] = useState<string[]>([])
  // Ref y no state: se actualiza al instante (un doble click rápido ocurre antes del re-render).
  const submittingRef = useRef(false)
  // Mismo id en cada reintento de ESTE checkout → nunca se crean dos órdenes por la misma compra.
  const orderIdRef = useRef<string | null>(null)

  if (items.length === 0) {
    return (
      <EmptyState
        title="No hay nada para confirmar"
        description="Tu carrito está vacío."
        action={<Link to="/products" className="font-semibold text-brand-700 underline">Ver productos</Link>}
      />
    )
  }

  async function handleConfirm() {
    if (submittingRef.current || !user) return
    submittingRef.current = true
    setIsSubmitting(true)
    setError(null)
    setNotices([])
    try {
      // 1) Revalidar contra Firestore: el carrito vive en el navegador y puede estar desactualizado.
      const fresh = await getProductsByIds(items.map((item) => item.product.id))
      const issues = findCartIssues(items, fresh)
      if (issues.length > 0) {
        syncProducts([...fresh.values()].filter((p): p is Product => p !== null))
        setNotices(issues.map((issue) => describeCartIssue(issue, formatPrice)))
        orderIdRef.current = null // el carrito cambió: es una compra nueva
        return // el usuario revisa y vuelve a confirmar
      }

      // 2) Crear la orden (idempotente por id).
      orderIdRef.current ??= newOrderId()
      const orderId = await createOrder({ orderId: orderIdRef.current, user, items: buildOrderItems(items) })

      // 3) Solo si se guardó: vaciar el carrito y mostrar la confirmación.
      clearCart()
      navigate(`/checkout/success/${orderId}`, { replace: true })
    } catch (err: unknown) {
      console.error('[CheckoutPage] Error al confirmar la compra', err)
      // El carrito NO se toca: el usuario puede reintentar.
      setError(`${getFirestoreErrorMessage(err, 'No pudimos confirmar tu compra.')} Tu carrito sigue guardado.`)
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Confirmar compra</h1>
        <p className="mt-1 text-neutral-600">
          Revisá tu pedido. El pago es <strong>simulado</strong>: al confirmar se registra la orden.
        </p>
      </div>

      {notices.length > 0 && (
        <Alert variant="info">
          <p className="font-semibold">Actualizamos tu carrito con los datos actuales:</p>
          <ul className="mt-1 list-disc pl-5">
            {notices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
          <p className="mt-1">Revisá el resumen y confirmá de nuevo.</p>
        </Alert>
      )}
      {error && <Alert>{error}</Alert>}

      <OrderItemsTable items={buildOrderItems(items)} total={total} />

      <p className="text-sm text-neutral-600">
        La confirmación queda asociada a <strong>{user?.email}</strong>.
      </p>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Link to="/cart" className="py-2.5 text-center font-semibold text-brand-700 hover:underline">
          ← Volver al carrito
        </Link>
        <Button onClick={handleConfirm} isLoading={isSubmitting} loadingText="Procesando…">
          Confirmar compra · {formatPrice(total)}
        </Button>
      </div>
    </section>
  )
}
