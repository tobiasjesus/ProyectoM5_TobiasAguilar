import { describe, expect, it, vi } from 'vitest'

vi.mock('./firebase', () => ({ db: {} }))
vi.mock('./orderService', () => ({ getOrdersByUser: vi.fn() }))
import { findPurchaseOrder } from './reviewService'
import type { Order } from '../types/order'

function order(overrides: Partial<Order>): Order {
  return {
    id: 'o1',
    userId: 'u1',
    userEmail: 'u1@test.com',
    items: [{ productId: 'p1', name: 'Remera', priceAtPurchase: 1000, quantity: 1 }],
    productIds: ['p1'],
    total: 1000,
    status: 'completed',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

describe('findPurchaseOrder (mismo criterio que las reglas)', () => {
  it('acepta una orden no cancelada que incluye el producto en productIds', () => {
    expect(findPurchaseOrder([order({})], 'p1')?.id).toBe('o1')
  })
  it('ignora órdenes canceladas', () => {
    expect(findPurchaseOrder([order({ status: 'cancelled' })], 'p1')).toBeUndefined()
  })
  it('ignora órdenes viejas sin productIds (las reglas las rechazarían)', () => {
    expect(findPurchaseOrder([order({ productIds: undefined })], 'p1')).toBeUndefined()
  })
  it('ignora órdenes de otros productos', () => {
    expect(findPurchaseOrder([order({})], 'p2')).toBeUndefined()
  })
})
