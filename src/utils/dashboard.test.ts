import { describe, expect, it } from 'vitest'
import { computeDashboardStats } from './dashboard'
import type { Order } from '../types/order'

const NOW = new Date(2026, 11, 8, 12, 0) // 8/12/2026 12:00 (hora local)

function order(overrides: Partial<Order>): Order {
  return {
    id: Math.random().toString(36).slice(2),
    userId: 'u1',
    userEmail: 'u1@test.com',
    items: [{ productId: 'p1', name: 'Remera', priceAtPurchase: 1000, quantity: 1 }],
    total: 1000,
    status: 'pending',
    createdAt: new Date(2026, 11, 8, 10, 0),
    updatedAt: new Date(2026, 11, 8, 10, 0),
    ...overrides,
  }
}

describe('computeDashboardStats', () => {
  const orders = [
    order({ total: 3000, status: 'completed', items: [{ productId: 'p1', name: 'Remera', priceAtPurchase: 1000, quantity: 3 }] }),
    order({ total: 500, status: 'pending', items: [{ productId: 'p2', name: 'Gorra', priceAtPurchase: 500, quantity: 1 }], createdAt: new Date(2026, 11, 7, 23, 30) }),
    order({ total: 9999, status: 'cancelled', items: [{ productId: 'p2', name: 'Gorra', priceAtPurchase: 9999, quantity: 1 }] }),
  ]
  const stats = computeDashboardStats(orders, NOW)

  it('excluye las canceladas de ventas, cantidad de órdenes y ticket promedio', () => {
    expect(stats.revenue).toBe(3500)
    expect(stats.validOrders).toBe(2)
    expect(stats.averageTicket).toBe(1750)
    expect(stats.pendingOrders).toBe(1)
  })

  it('arma los últimos 14 días completos (con ceros) y asigna cada venta a su día local', () => {
    expect(stats.salesByDay).toHaveLength(14)
    expect(stats.salesByDay.at(-1)).toMatchObject({ date: '2026-12-08', total: 3000 })
    expect(stats.salesByDay.at(-2)).toMatchObject({ date: '2026-12-07', total: 500 }) // 23:30 sigue siendo el 7
    expect(stats.salesByDay[0]).toMatchObject({ date: '2026-11-25', total: 0 })
  })

  it('cuenta órdenes por cada estado, incluidas las canceladas', () => {
    expect(stats.ordersByStatus.map((s) => [s.status, s.count])).toEqual([
      ['pending', 1],
      ['processing', 0],
      ['completed', 1],
      ['cancelled', 1],
    ])
  })

  it('ordena los productos más vendidos por unidades, sin contar canceladas', () => {
    expect(stats.topProducts).toEqual([
      { productId: 'p1', name: 'Remera', units: 3 },
      { productId: 'p2', name: 'Gorra', units: 1 },
    ])
  })

  it('sin órdenes devuelve ceros (sin dividir por cero)', () => {
    const empty = computeDashboardStats([], NOW)
    expect(empty.revenue).toBe(0)
    expect(empty.averageTicket).toBe(0)
    expect(empty.topProducts).toEqual([])
  })
})
