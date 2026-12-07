import { Link } from 'react-router-dom'
import { CATEGORY_LABELS } from '../../types/category'
import type { Product } from '../../types/product'
import { formatPrice } from '../../utils/format'
import { ProductImage } from './ProductImage'

// Componente presentacional: recibe un Product tipado y solo lo muestra.
// No consulta servicios ni contexts.
export function ProductCard({ product }: { product: Product }) {
  const outOfStock = product.stock === 0
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-shadow hover:shadow-md">
      <Link to={`/products/${product.id}`} className="flex h-full flex-col focus-visible:outline-2 focus-visible:outline-brand-700">
        <div className="relative">
          <ProductImage imageUrl={product.imageUrl} name={product.name} categoryId={product.categoryId} />
          {outOfStock && (
            <span className="absolute left-2 top-2 rounded bg-ink px-2 py-0.5 text-xs font-semibold text-white">Sin stock</span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3">
          <p className="text-xs uppercase tracking-wide text-neutral-500">{CATEGORY_LABELS[product.categoryId]}</p>
          <h3 className="font-semibold leading-snug group-hover:text-brand-700">{product.name}</h3>
          <p className="mt-auto pt-2 text-lg font-bold text-brand-700">{formatPrice(product.price)}</p>
        </div>
      </Link>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white">
      <div className="aspect-square w-full bg-neutral-200" />
      <div className="flex flex-col gap-2 p-3">
        <div className="h-3 w-1/3 rounded bg-neutral-200" />
        <div className="h-4 w-4/5 rounded bg-neutral-200" />
        <div className="mt-2 h-5 w-1/2 rounded bg-neutral-200" />
      </div>
    </div>
  )
}
