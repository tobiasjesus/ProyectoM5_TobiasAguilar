import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAsync } from '../../hooks/useAsync'
import { getProductById, updateProduct } from '../../services/productService'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import { ProductForm, type ProductFormSubmit } from '../../components/admin/ProductForm'
import { LoadingState } from '../../components/feedback/LoadingState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { EmptyState } from '../../components/feedback/EmptyState'
import { resolveProductInput } from './productSubmit'

export function AdminProductEditPage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  // Para editar se lee SIEMPRE la versión actual de Firestore (no el cache del catálogo).
  const load = useCallback(() => getProductById(id), [id])
  const { state, retry } = useAsync(load)

  const backLink = (
    <Link to="/admin/products" className="text-sm font-semibold text-brand-700 hover:underline">
      ← Volver a productos
    </Link>
  )

  if (state.status === 'loading') return <LoadingState message="Cargando producto…" />
  if (state.status === 'error') {
    return <ErrorState message={getFirestoreErrorMessage(state.error, 'No pudimos cargar el producto.')} onRetry={retry} />
  }
  const product = state.data
  if (!product) return <EmptyState title="Producto no encontrado" action={backLink} />

  async function handleSubmit(data: ProductFormSubmit) {
    const input = await resolveProductInput(data)
    await updateProduct(id, input)
    navigate('/admin/products', { state: { flash: `Producto "${input.name}" actualizado.` } })
  }

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-6">
      {backLink}
      <h1 className="text-2xl font-bold">Editar producto</h1>
      <div className="rounded-xl bg-white p-6 shadow-sm">
        {/* key: si cambia el producto, el formulario arranca con sus datos */}
        <ProductForm key={product.id} initialProduct={product} submitLabel="Guardar cambios" onSubmit={handleSubmit} />
      </div>
    </section>
  )
}
