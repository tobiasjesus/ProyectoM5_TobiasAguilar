import { Link } from 'react-router-dom'
import { useCart } from '../hooks/useCart'
import { formatPrice } from '../utils/format'
import { CartItemRow } from '../components/cart/CartItemRow'
import { EmptyState } from '../components/feedback/EmptyState'
import { Button } from '../components/ui/Button'

// Container: toma el estado del carrito y lo reparte a componentes presentacionales.
export function CartPage() {
  const { items, total, itemCount, updateQuantity, removeItem, clearCart } = useCart()

  if (items.length === 0) {
    return (
      <section className="flex flex-col gap-6">
        <h1 className="text-2xl font-bold">Tu carrito</h1>
        <EmptyState
          title="Tu carrito está vacío"
          description="Recorré el catálogo y agregá lo que necesites para entrenar."
          action={
            <Link to="/products" className="rounded-md bg-brand-500 px-5 py-2.5 font-semibold text-ink hover:bg-brand-400">
              Ver productos
            </Link>
          }
        />
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-bold">Tu carrito</h1>
        <p className="text-neutral-600">
          {itemCount} {itemCount === 1 ? 'producto' : 'productos'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <ul className="rounded-xl border border-neutral-200 bg-white px-4">
          {items.map((item) => (
            <CartItemRow key={item.product.id} item={item} onQuantityChange={updateQuantity} onRemove={removeItem} />
          ))}
        </ul>

        <aside className="flex h-fit flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4" aria-label="Resumen de compra">
          <div className="flex items-center justify-between text-lg">
            <span className="font-semibold">Total</span>
            <span className="text-2xl font-extrabold" aria-live="polite">
              {formatPrice(total)}
            </span>
          </div>
          <Link
            to="/checkout"
            className="rounded-md bg-brand-500 px-5 py-2.5 text-center font-semibold text-ink hover:bg-brand-400 focus-visible:outline-2 focus-visible:outline-brand-700"
          >
            Ir al checkout
          </Link>
          <Button variant="ghost" size="sm" onClick={clearCart}>
            Vaciar carrito
          </Button>
          <Link to="/products" className="text-center text-sm font-semibold text-brand-700 hover:underline">
            Seguir comprando
          </Link>
        </aside>
      </div>
    </section>
  )
}
