import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useProducts } from '../hooks/useProducts'
import { getProductById } from '../services/productService'
import { getFirestoreErrorMessage } from '../utils/firestoreErrors'
import { formatPrice } from '../utils/format'
import { CATEGORY_LABELS } from '../types/category'
import type { Product } from '../types/product'
import { ProductImage } from '../components/product/ProductImage'
import { LoadingState } from '../components/feedback/LoadingState'
import { ErrorState } from '../components/feedback/ErrorState'
import { EmptyState } from '../components/feedback/EmptyState'
import { AddToCartButton } from '../components/cart/AddToCartButton'
import { ProductReviews } from '../components/review/ProductReviews'

// Unión discriminada: TypeScript garantiza que "product" solo existe cuando
// status === 'success' (no hay combinaciones imposibles como loading + product).
type DetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found' }
  | { status: 'success'; product: Product }

interface FetchResult {
  id: string
  attempt: number
  state: DetailState
}

export function ProductDetailPage() {
  const { id = '' } = useParams<{ id: string }>()
  const { products } = useProducts()

  // Si venimos del catálogo, el producto ya está en el context: se DERIVA en el render
  // y no se consulta de nuevo a Firestore.
  const cached = products.find((p) => p.id === id)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<FetchResult | null>(null)

  useEffect(() => {
    if (cached) return
    let cancelled = false // evita actualizar el estado si el usuario ya cambió de página
    getProductById(id)
      .then((product) => {
        if (cancelled) return
        setResult({ id, attempt, state: product ? { status: 'success', product } : { status: 'not-found' } })
      })
      .catch((err: unknown) => {
        console.error('[ProductDetailPage] Error al cargar el producto', err)
        if (cancelled) return
        setResult({
          id,
          attempt,
          state: { status: 'error', message: getFirestoreErrorMessage(err, 'No pudimos cargar el producto.') },
        })
      })
    return () => {
      cancelled = true
    }
  }, [id, attempt, cached])

  // Estado derivado: si el resultado guardado no corresponde a este id/intento, está cargando.
  const state: DetailState = cached
    ? { status: 'success', product: cached }
    : result && result.id === id && result.attempt === attempt
      ? result.state
      : { status: 'loading' }

  const backLink = (
    <Link to="/products" className="text-sm font-semibold text-brand-700 hover:underline">
      ← Volver al catálogo
    </Link>
  )

  if (state.status === 'loading') return <LoadingState message="Cargando producto…" />
  if (state.status === 'error') {
    return <ErrorState message={state.message} onRetry={() => setAttempt((n) => n + 1)} />
  }
  if (state.status === 'not-found') {
    return <EmptyState title="Producto no encontrado" description="Puede que ya no esté disponible." action={backLink} />
  }

  const { product } = state
  const outOfStock = product.stock === 0

  return (
    <article className="flex flex-col gap-6">
      {backLink}
      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <ProductImage
          imageUrl={product.imageUrl}
          name={product.name}
          categoryId={product.categoryId}
          className="rounded-xl"
        />
        <div className="flex flex-col gap-4">
          <p className="text-sm uppercase tracking-wide text-neutral-500">{CATEGORY_LABELS[product.categoryId]}</p>
          <h1 className="text-2xl font-bold md:text-3xl">{product.name}</h1>
          <p className="text-3xl font-extrabold text-brand-700">{formatPrice(product.price)}</p>
          <p className={outOfStock ? 'font-semibold text-red-700' : 'text-neutral-600'}>
            {outOfStock ? 'Sin stock' : `Stock disponible: ${product.stock}`}
          </p>
          <p className="whitespace-pre-line leading-relaxed text-neutral-800">{product.description}</p>
          {/* key: al pasar a otro producto, el botón arranca de cero (sin el "✓ agregado" anterior) */}
          <AddToCartButton key={product.id} product={product} />
        </div>
      </div>
      <ProductReviews productId={product.id} />
    </article>
  )
}
