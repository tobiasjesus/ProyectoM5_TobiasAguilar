import { describe, expect, it } from 'vitest'
import { validateProduct, validateReview, type ProductFormValues } from './validation'
import { validateImageFile } from './imageValidation'

const valid: ProductFormValues = {
  name: 'Remera Dry Fit',
  description: 'Remera liviana para correr.',
  price: '15999.90',
  stock: '10',
  categoryId: 'remeras',
}

describe('validateProduct', () => {
  it('no informa errores con datos válidos (stock 0 es válido)', () => {
    expect(validateProduct(valid)).toEqual({})
    expect(validateProduct({ ...valid, stock: '0' })).toEqual({})
  })

  it('valida cada campo', () => {
    const errors = validateProduct({ name: 'ab', description: 'corta', price: '0', stock: '2.5', categoryId: '' })
    expect(Object.keys(errors).sort()).toEqual(['categoryId', 'description', 'name', 'price', 'stock'])
  })

  it('rechaza precios con más de 2 decimales, negativos o texto', () => {
    expect(validateProduct({ ...valid, price: '10.999' }).price).toBeDefined()
    expect(validateProduct({ ...valid, price: '-5' }).price).toBeDefined()
    expect(validateProduct({ ...valid, price: 'abc' }).price).toBeDefined()
  })
})

describe('validateImageFile', () => {
  it('acepta imágenes permitidas y rechaza otros tipos o archivos pesados', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 1000 })).toBeNull()
    expect(validateImageFile({ type: 'application/pdf', size: 1000 })).toMatch(/Formato/)
    expect(validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024 })).toMatch(/5 MB/)
  })
})

describe('validateReview', () => {
  it('exige puntuación de 1 a 5 y comentario de 3 a 500 caracteres', () => {
    expect(validateReview({ rating: 5, comment: 'Muy bueno' })).toEqual({})
    expect(Object.keys(validateReview({ rating: 0, comment: 'ok' })).sort()).toEqual(['comment', 'rating'])
    expect(validateReview({ rating: 6, comment: 'Muy bueno' }).rating).toBeDefined()
    expect(validateReview({ rating: 3, comment: 'x'.repeat(501) }).comment).toBeDefined()
  })
})
