import { describe, expect, it } from 'vitest'
import { calculateTotal, cartReducer, initialCartState } from './cartReducer'
import { productFixture } from '../../test/fixtures'
import type { CartState } from '../../types/cart'

// Helper: arma un estado agregando productos con el propio reducer (sin armar objetos a mano).
function stateWith(...products: ReturnType<typeof productFixture>[]): CartState {
  return products.reduce<CartState>((state, product) => cartReducer(state, { type: 'ADD_ITEM', payload: product }), initialCartState)
}

describe('cartReducer', () => {
  describe('ADD_ITEM', () => {
    it('agrega un producto nuevo con cantidad 1 y calcula el total', () => {
      // Arrange
      const product = productFixture({ price: 1500 })
      // Act
      const state = cartReducer(initialCartState, { type: 'ADD_ITEM', payload: product })
      // Assert
      expect(state.items).toHaveLength(1)
      expect(state.items[0].quantity).toBe(1)
      expect(state.items[0].addedAt).toBeInstanceOf(Date)
      expect(state.total).toBe(1500)
    })

    it('si el producto ya está, incrementa la cantidad (no duplica la línea)', () => {
      const product = productFixture({ price: 1000 })
      const state = stateWith(product, product)
      expect(state.items).toHaveLength(1)
      expect(state.items[0].quantity).toBe(2)
      expect(state.total).toBe(2000)
    })

    it('no supera el stock disponible', () => {
      const product = productFixture({ stock: 2 })
      const full = stateWith(product, product)
      const next = cartReducer(full, { type: 'ADD_ITEM', payload: product })
      expect(next).toBe(full) // misma referencia: no hubo cambio
      expect(next.items[0].quantity).toBe(2)
    })

    it('no agrega productos sin stock', () => {
      const state = cartReducer(initialCartState, { type: 'ADD_ITEM', payload: productFixture({ stock: 0 }) })
      expect(state).toBe(initialCartState)
    })

    it('no muta el estado anterior (inmutabilidad)', () => {
      const before = stateWith(productFixture())
      const snapshot = structuredClone(before)
      cartReducer(before, { type: 'ADD_ITEM', payload: productFixture() })
      expect(before).toEqual(snapshot)
    })
  })

  describe('UPDATE_QUANTITY', () => {
    it('actualiza la cantidad y recalcula el total', () => {
      const state = stateWith(productFixture({ price: 1000 }))
      const next = cartReducer(state, { type: 'UPDATE_QUANTITY', payload: { productId: 'p1', quantity: 3 } })
      expect(next.items[0].quantity).toBe(3)
      expect(next.total).toBe(3000)
    })

    it('con cantidad 0 o negativa elimina el producto', () => {
      const state = stateWith(productFixture())
      const zero = cartReducer(state, { type: 'UPDATE_QUANTITY', payload: { productId: 'p1', quantity: 0 } })
      const negative = cartReducer(state, { type: 'UPDATE_QUANTITY', payload: { productId: 'p1', quantity: -2 } })
      expect(zero.items).toHaveLength(0)
      expect(zero.total).toBe(0)
      expect(negative.items).toHaveLength(0)
    })

    it('limita la cantidad al stock', () => {
      const state = stateWith(productFixture({ stock: 4 }))
      const next = cartReducer(state, { type: 'UPDATE_QUANTITY', payload: { productId: 'p1', quantity: 99 } })
      expect(next.items[0].quantity).toBe(4)
    })

    it('ignora productos que no están en el carrito y valores no numéricos', () => {
      const state = stateWith(productFixture())
      expect(cartReducer(state, { type: 'UPDATE_QUANTITY', payload: { productId: 'otro', quantity: 2 } })).toBe(state)
      expect(cartReducer(state, { type: 'UPDATE_QUANTITY', payload: { productId: 'p1', quantity: Number.NaN } })).toBe(state)
    })
  })

  describe('REMOVE_ITEM', () => {
    it('elimina solo el producto indicado y recalcula el total', () => {
      const state = stateWith(productFixture({ id: 'a', price: 100 }), productFixture({ id: 'b', price: 250 }))
      const next = cartReducer(state, { type: 'REMOVE_ITEM', payload: { productId: 'a' } })
      expect(next.items.map((i) => i.product.id)).toEqual(['b'])
      expect(next.total).toBe(250)
    })

    it('remover un producto inexistente no cambia el estado', () => {
      const state = stateWith(productFixture())
      expect(cartReducer(state, { type: 'REMOVE_ITEM', payload: { productId: 'no-existe' } })).toBe(state)
    })
  })

  describe('CLEAR_CART', () => {
    it('vacía el carrito y deja el total en 0', () => {
      const state = stateWith(productFixture({ id: 'a' }), productFixture({ id: 'b' }))
      const next = cartReducer(state, { type: 'CLEAR_CART' })
      expect(next.items).toEqual([])
      expect(next.total).toBe(0)
    })
  })
})

describe('SYNC_PRODUCTS (revalidación en el checkout)', () => {
  it('actualiza precios, ajusta cantidades al stock y quita borrados o sin stock', () => {
    const state = stateWith(
      productFixture({ id: 'precio', price: 100 }),
      productFixture({ id: 'stock', price: 100, stock: 5 }),
      productFixture({ id: 'stock', price: 100, stock: 5 }),
      productFixture({ id: 'agotado' }),
      productFixture({ id: 'borrado' }),
    )
    const next = cartReducer(state, {
      type: 'SYNC_PRODUCTS',
      payload: {
        products: [
          productFixture({ id: 'precio', price: 150 }),
          productFixture({ id: 'stock', price: 100, stock: 1 }),
          productFixture({ id: 'agotado', stock: 0 }),
        ],
      },
    })
    expect(next.items.map((i) => [i.product.id, i.quantity])).toEqual([
      ['precio', 1],
      ['stock', 1],
    ])
    expect(next.total).toBe(250)
  })
})

describe('calculateTotal', () => {
  it('suma varios productos y redondea los decimales de punto flotante', () => {
    const state = stateWith(productFixture({ id: 'a', price: 0.1 }), productFixture({ id: 'b', price: 0.2 }))
    expect(calculateTotal(state.items)).toBe(0.3) // sin redondeo daría 0.30000000000000004
  })

  it('devuelve 0 para un carrito vacío', () => {
    expect(calculateTotal([])).toBe(0)
  })
})
