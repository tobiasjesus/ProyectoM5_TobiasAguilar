import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useProducts } from '../hooks/useProducts'
import { useDebounce } from '../hooks/useDebounce'
import { CATEGORY_IDS, CATEGORY_LABELS, isCategoryId, type CategoryId } from '../types/category'
import { ProductGrid, ProductGridSkeleton } from '../components/product/ProductGrid'
import { EmptyState } from '../components/feedback/EmptyState'
import { ErrorState } from '../components/feedback/ErrorState'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'

const SEARCH_DEBOUNCE_MS = 400
const MIN_SEARCH_LENGTH = 2

// Container del catálogo: maneja los controles locales (input, categoría) y decide
// qué estado mostrar. Los datos y la paginación los coordina ProductsContext.
export function ProductsPage() {
  const { products, loading, loadingMore, error, loadMoreError, hasMore, loadFirstPage, loadMore, retry } =
    useProducts()

  // La categoría vive en la URL (?category=calzado): se puede compartir el link
  // y el botón Atrás del navegador funciona. Se valida con el type guard.
  const [searchParams, setSearchParams] = useSearchParams()
  const rawCategory = searchParams.get('category')
  const categoryId: CategoryId | undefined = isCategoryId(rawCategory) ? rawCategory : undefined

  // El texto del input es estado LOCAL (cambia en cada tecla); la consulta usa el valor con debounce.
  const [searchText, setSearchText] = useState('')
  const debouncedSearch = useDebounce(searchText, SEARCH_DEBOUNCE_MS)
  const normalized = debouncedSearch.trim().toLowerCase()
  const searchPrefix = normalized.length >= MIN_SEARCH_LENGTH ? normalized : undefined

  useEffect(() => {
    void loadFirstPage({ categoryId, searchPrefix })
  }, [categoryId, searchPrefix, loadFirstPage])

  function selectCategory(next: CategoryId | undefined) {
    const params = new URLSearchParams(searchParams)
    if (next) params.set('category', next)
    else params.delete('category')
    setSearchParams(params)
  }

  function clearFilters() {
    setSearchText('')
    selectCategory(undefined)
  }

  const hasFilters = Boolean(categoryId || searchPrefix)
  const tooShort = searchText.trim().length > 0 && searchText.trim().length < MIN_SEARCH_LENGTH

  function renderResults() {
    if (loading) return <ProductGridSkeleton />
    if (error) return <ErrorState message={error} onRetry={() => void retry()} />
    if (products.length === 0) {
      return (
        <EmptyState
          title={hasFilters ? 'No encontramos productos' : 'Todavía no hay productos cargados'}
          description={
            hasFilters && (
              <p>
                {searchPrefix && (
                  <>
                    No hay resultados para “<strong>{debouncedSearch.trim()}</strong>”
                  </>
                )}
                {searchPrefix && categoryId && ' en '}
                {!searchPrefix && categoryId && 'No hay productos en '}
                {categoryId && <strong>{CATEGORY_LABELS[categoryId]}</strong>}.
              </p>
            )
          }
          action={
            hasFilters && (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            )
          }
        />
      )
    }
    return (
      <>
        <ProductGrid products={products} />
        <div className="mt-6 flex flex-col items-center gap-3">
          {loadMoreError && <Alert>{loadMoreError}</Alert>}
          {hasMore && (
            <Button variant="secondary" onClick={() => void loadMore()} isLoading={loadingMore} loadingText="Cargando más productos…">
              Cargar más
            </Button>
          )}
        </div>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold md:text-3xl">Productos</h1>
        <p className="text-neutral-600">Encontrá la ropa ideal para tu deporte.</p>
      </header>

      <section aria-label="Filtros" className="flex flex-col gap-3">
        <div>
          <label htmlFor="product-search" className="sr-only">
            Buscar productos por nombre
          </label>
          <input
            id="product-search"
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar por nombre (ej: remera)"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-500/40 md:max-w-md"
          />
          {tooShort && (
            <p className="mt-1 text-sm text-neutral-600">Escribí al menos {MIN_SEARCH_LENGTH} letras para buscar.</p>
          )}
        </div>

        <div role="group" aria-label="Filtrar por categoría" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <CategoryChip label="Todas" active={!categoryId} onClick={() => selectCategory(undefined)} />
          {CATEGORY_IDS.map((id) => (
            <CategoryChip key={id} label={CATEGORY_LABELS[id]} active={categoryId === id} onClick={() => selectCategory(id)} />
          ))}
        </div>
      </section>

      <section aria-label="Resultados" aria-live="polite">
        {renderResults()}
      </section>
    </div>
  )
}

function CategoryChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        active ? 'border-brand-500 bg-brand-500 text-ink' : 'border-neutral-300 bg-white hover:border-brand-500'
      }`}
    >
      {label}
    </button>
  )
}
