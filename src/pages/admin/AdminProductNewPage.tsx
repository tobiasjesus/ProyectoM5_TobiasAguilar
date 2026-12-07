import { Link, useNavigate } from 'react-router-dom'
import { createProduct } from '../../services/productService'
import { ProductForm, type ProductFormSubmit } from '../../components/admin/ProductForm'
import { resolveProductInput } from './productSubmit'

export function AdminProductNewPage() {
  const navigate = useNavigate()

  async function handleSubmit(data: ProductFormSubmit) {
    const input = await resolveProductInput(data)
    await createProduct(input)
    navigate('/admin/products', { state: { flash: `Producto "${input.name}" creado.` } })
  }

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link to="/admin/products" className="text-sm font-semibold text-brand-700 hover:underline">
        ← Volver a productos
      </Link>
      <h1 className="text-2xl font-bold">Nuevo producto</h1>
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <ProductForm submitLabel="Crear producto" onSubmit={handleSubmit} />
      </div>
    </section>
  )
}
