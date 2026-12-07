import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProductForm } from './ProductForm'
import { productFixture } from '../../test/fixtures'

describe('<ProductForm />', () => {
  it('muestra el error de un campo al salir de él (onBlur), no antes', async () => {
    const user = userEvent.setup()
    render(<ProductForm submitLabel="Crear producto" onSubmit={vi.fn()} />)

    const name = screen.getByLabelText('Nombre')
    await user.type(name, 'ab')
    expect(screen.queryByText(/entre 3 y 80/)).not.toBeInTheDocument()

    await user.tab()
    expect(screen.getByText(/entre 3 y 80/)).toBeInTheDocument()
    expect(name).toHaveAttribute('aria-invalid', 'true')
  })

  it('no envía si hay errores', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ProductForm submitLabel="Crear producto" onSubmit={onSubmit} />)

    await user.click(screen.getByRole('button', { name: 'Crear producto' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Elegí una categoría.')).toBeInTheDocument()
  })

  it('envía los datos convertidos a número y conserva la imagen actual al editar', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const product = productFixture({ imageUrl: 'https://bucket.s3.us-east-2.amazonaws.com/products/a.jpg' })
    render(<ProductForm initialProduct={product} submitLabel="Guardar cambios" onSubmit={onSubmit} />)

    const price = screen.getByLabelText('Precio (ARS)')
    await user.clear(price)
    await user.type(price, '2500.50')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(onSubmit).toHaveBeenCalledWith({
      input: { name: product.name, description: product.description, price: 2500.5, stock: product.stock, categoryId: 'remeras' },
      imageFile: null,
      currentImageUrl: product.imageUrl,
    })
  })

  it('muestra el error de guardado y permite reintentar', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockRejectedValue({ code: 'permission-denied' })
    render(<ProductForm initialProduct={productFixture()} submitLabel="Guardar cambios" onSubmit={onSubmit} />)

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No tenés permisos')
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeEnabled()
  })
})
