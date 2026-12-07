import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import type { Product } from '../../types/product'
import { Button } from '../ui/Button'

// Botón inteligente: consulta el carrito para saber cuántas unidades ya hay
// y no deja superar el stock (la misma regla la aplica el reducer como red de seguridad).
export function AddToCartButton({ product }: { product: Product }) {
  const { addItem, getQuantity } = useCart()
  const [justAdded, setJustAdded] = useState(false)
  const inCart = getQuantity(product.id)
  const outOfStock = product.stock <= 0
  const atMax = inCart >= product.stock

  function handleClick() {
    addItem(product)
    setJustAdded(true)
  }

  let label = 'Agregar al carrito'
  if (outOfStock) label = 'Sin stock'
  else if (atMax) label = 'Máximo en el carrito'

  return (
    <div className="flex flex-col gap-2">
      <Button size="md" onClick={handleClick} disabled={outOfStock || atMax} className="sm:w-fit">
        {label}
      </Button>
      {/* aria-live: el lector de pantalla anuncia el cambio sin mover el foco */}
      <p aria-live="polite" className="text-sm text-neutral-700">
        {justAdded && inCart > 0 && (
          <>
            ✓ Tenés {inCart} {inCart === 1 ? 'unidad' : 'unidades'} en el carrito.{' '}
            <Link to="/cart" className="font-semibold text-brand-700 underline">
              Ver carrito
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
