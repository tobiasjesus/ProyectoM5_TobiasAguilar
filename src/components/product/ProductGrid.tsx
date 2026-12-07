import type { Product } from '../../types/product'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

// Grilla responsive mobile-first: columnas automáticas de mínimo ~180px.
// Los skeletons usan la MISMA grilla para que no haya "salto" visual al llegar los datos.
export const PRODUCT_GRID_CLASS = 'grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-4'

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className={PRODUCT_GRID_CLASS}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div aria-live="polite" aria-busy="true">
      <span className="sr-only">Cargando productos…</span>
      <div className={PRODUCT_GRID_CLASS}>
        {Array.from({ length: count }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}
