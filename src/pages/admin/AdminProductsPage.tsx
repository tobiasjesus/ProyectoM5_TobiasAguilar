import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useProducts } from '../../hooks/useProducts'
import { useDebounce } from '../../hooks/useDebounce'
import { deleteProduct } from '../../services/productService'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import { formatPrice } from '../../utils/format'
import { CATEGORY_LABELS } from '../../types/category'
import type { Product } from '../../types/product'
import { ProductImage } from '../../components/product/ProductImage'
import { LoadingState } from '../../components/feedback/LoadingState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { EmptyState } from '../../components/feedback/EmptyState'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'

function readFlash(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'flash' in state && typeof state.flash === 'string') {
    return state.flash
  }
  return null
}

// Fila con borrado en DOS pasos (sin window.confirm): "Eliminar" → "¿Confirmar?".
function ProductRow({ product, onDeleted }: { product: Product; onDeleted: (name: string) => void }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await deleteProduct(product.id)
      onDeleted(product.name)
    } catch (err: unknown) {
      console.error('[AdminProductsPage] Error al eliminar', err)
      setError(getFirestoreErrorMessage(err, 'No se pudo eliminar.'))
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <tr className="border-t border-neutral-200 align-middle">
      <td className="px-3 py-2">
        <div className="w-12">
          <ProductImage imageUrl={product.imageUrl} name={product.name} categoryId={product.categoryId} compact className="rounded" />
        </div>
      </td>
      <th scope="row" className="px-3 py-2 text-left font-semibold">
        {product.name}
        {error && <p role="alert" className="text-xs font-normal text-red-700">{error}</p>}
      </th>
      <td className="px-3 py-2 text-neutral-600">{CATEGORY_LABELS[product.categoryId]}</td>
      <td className="px-3 py-2 text-right">{formatPrice(product.price)}</td>
      <td className={`px-3 py-2 text-right ${product.stock === 0 ? 'font-semibold text-red-700' : ''}`}>{product.stock}</td>
      <td className="px-3 py-2">
        <div className="flex justify-end gap-2">
          {!confirming ? (
            <>
              <Link
                to={`/admin/products/${product.id}/edit`}
                className="rounded-md border border-ink px-3 py-1.5 text-sm font-semibold hover:bg-neutral-100"
                aria-label={`Editar ${product.name}`}
              >
                Editar
              </Link>
              <Button variant="ghost" size="sm" className="text-red-700" onClick={() => setConfirming(true)} aria-label={`Eliminar ${product.name}`}>
                Eliminar
              </Button>
            </>
          ) : (
            <>
              <Button variant="danger" size="sm" isLoading={deleting} loadingText="Eliminando…" onClick={handleDelete}>
                Confirmar
              </Button>
              <Button variant="ghost" size="sm" disabled={deleting} onClick={() => setConfirming(false)}>
                Cancelar
              </Button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}

export function AdminProductsPage() {
  const { products, loading, loadingMore, error, loadMoreError, hasMore, loadFirstPage, loadMore, retry } = useProducts()
  const location = useLocation()
  const navigate = useNavigate()
  const [flash, setFlash] = useState<string | null>(() => readFlash(location.state))
  const [searchText, setSearchText] = useState('')
  const debounced = useDebounce(searchText.trim().toLowerCase(), 400)
  const searchPrefix = debounced.length >= 2 ? debounced : undefined

  // Limpia el mensaje del historial (si no, reaparece al recargar o volver atrás).
  useEffect(() => {
    if (readFlash(location.state)) navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  useEffect(() => {
    void loadFirstPage({ searchPrefix })
  }, [searchPrefix, loadFirstPage])

  function handleDeleted(name: string) {
    setFlash(`Producto "${name}" eliminado.`)
    void retry() // recarga la lista con los datos actuales
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Productos</h1>
        <Link to="/admin/products/new" className="rounded-md bg-brand-500 px-5 py-2.5 text-center font-semibold text-ink hover:bg-brand-400">
          + Nuevo producto
        </Link>
      </div>

      {flash && <Alert variant="success">{flash}</Alert>}

      <div className="flex flex-col gap-1">
        <label htmlFor="admin-search" className="sr-only">Buscar productos por nombre</label>
        <input
          id="admin-search"
          type="search"
          placeholder="Buscar por nombre…"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="w-full max-w-sm rounded-md border border-neutral-300 bg-white px-3 py-2 outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-500/40"
        />
      </div>

      {loading && <LoadingState message="Cargando productos…" />}
      {!loading && error && <ErrorState message={error} onRetry={() => void retry()} />}
      {!loading && !error && products.length === 0 && (
        <EmptyState title={searchPrefix ? 'No hay productos con ese nombre' : 'Todavía no hay productos'} />
      )}
      {!loading && !error && products.length > 0 && (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">Listado de productos</caption>
            <thead className="bg-neutral-50 text-left text-neutral-600">
              <tr>
                <th scope="col" className="px-3 py-3"><span className="sr-only">Imagen</span></th>
                <th scope="col" className="px-3 py-3 font-semibold">Nombre</th>
                <th scope="col" className="px-3 py-3 font-semibold">Categoría</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Precio</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Stock</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <ProductRow key={product.id} product={product} onDeleted={handleDeleted} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {loadMoreError && <Alert>{loadMoreError}</Alert>}
      {!loading && hasMore && products.length > 0 && (
        <div className="flex justify-center">
          <Button variant="secondary" isLoading={loadingMore} loadingText="Cargando…" onClick={() => void loadMore()}>
            Cargar más
          </Button>
        </div>
      )}
    </section>
  )
}
