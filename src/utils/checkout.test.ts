import { describe, expect, it } from 'vitest'
import { buildOrderItems, calculateOrderTotal, findCartIssues } from './checkout'
import { productFixture } from '../test/fixtures'
import type { CartItem } from '../types/cart'
import type { Product } from '../types/product'

function item(product: Product, quantity: number): CartItem {
  return { product, quantity, addedAt: new Date() }
}

describe('findCartIssues', () => {
  it('no informa problemas si el carrito coincide con Firestore', () => {
    const p = productFixture()
    expect(findCartIssues([item(p, 2)], new Map([[p.id, p]]))).toEqual([])
  })

  it('detecta producto borrado, sin stock, stock insuficiente y cambio de precio', () => {
    const items = [
      item(productFixture({ id: 'a' }), 1),
      item(productFixture({ id: 'b' }), 1),
      item(productFixture({ id: 'c' }), 4),
      item(productFixture({ id: 'd', price: 100 }), 1),
    ]
    const fresh = new Map<string, Product | null>([
      ['a', null],
      ['b', productFixture({ id: 'b', stock: 0 })],
      ['c', productFixture({ id: 'c', stock: 2 })],
      ['d', productFixture({ id: 'd', price: 120 })],
    ])
    expect(findCartIssues(items, fresh).map((i) => i.kind)).toEqual([
      'removed',
      'out-of-stock',
      'insufficient-stock',
      'price-changed',
    ])
  })
})

describe('buildOrderItems / calculateOrderTotal', () => {
  it('arma la foto de cada ítem con el precio de compra y calcula el total', () => {
    const items = [item(productFixture({ id: 'a', name: 'A', price: 1000 }), 2), item(productFixture({ id: 'b', price: 0.1 }), 3)]
    const snapshot = buildOrderItems(items)
    expect(snapshot[0]).toEqual({ productId: 'a', name: 'A', priceAtPurchase: 1000, quantity: 2 })
    expect(calculateOrderTotal(snapshot)).toBe(2000.3)
  })
})
