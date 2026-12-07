import { Link } from 'react-router-dom'
import type { CartItem } from '../../types/cart'
import { formatPrice } from '../../utils/format'
import { ProductImage } from '../product/ProductImage'
import { QuantitySelector } from './QuantitySelector'

interface CartItemRowProps {
  item: CartItem
  onQuantityChange: (productId: string, quantity: number) => void
  onRemove: (productId: string) => void
}

export function CartItemRow({ item, onQuantityChange, onRemove }: CartItemRowProps) {
  const { product, quantity } = item
  const atMax = quantity >= product.stock
  return (
    <li className="flex gap-4 border-b border-neutral-200 py-4 last:border-b-0">
      <Link to={`/products/${product.id}`} className="w-20 shrink-0 sm:w-24">
        <ProductImage imageUrl={product.imageUrl} name={product.name} categoryId={product.categoryId} compact className="rounded-md" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <Link to={`/products/${product.id}`} className="font-semibold hover:text-brand-700">
            {product.name}
          </Link>
          <p className="text-sm text-neutral-600">{formatPrice(product.price)} c/u</p>
          {atMax && <p className="text-xs text-neutral-500">Máximo disponible: {product.stock}</p>}
        </div>
        <div className="flex items-center gap-4">
          <QuantitySelector
            quantity={quantity}
            max={product.stock}
            label={product.name}
            onChange={(next) => onQuantityChange(product.id, next)}
          />
          <p className="w-28 text-right font-bold">{formatPrice(product.price * quantity)}</p>
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            className="rounded-md px-2 py-1 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700"
            aria-label={`Eliminar ${product.name} del carrito`}
          >
            Eliminar
          </button>
        </div>
      </div>
    </li>
  )
}
