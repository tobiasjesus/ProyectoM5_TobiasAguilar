import { ORDER_STATUSES, ORDER_STATUS_LABELS, type Order, type OrderStatus } from '../types/order'

export interface DashboardStats {
  revenue: number // ventas = órdenes NO canceladas
  validOrders: number
  averageTicket: number
  pendingOrders: number
  salesByDay: { date: string; label: string; total: number }[] // últimos N días, incluye días en 0
  ordersByStatus: { status: OrderStatus; label: string; count: number }[]
  topProducts: { productId: string; name: string; units: number }[]
}

function dayKey(date: Date): string {
  // Fecha local YYYY-MM-DD (no toISOString, que usa UTC y corre el día a la noche)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const round2 = (value: number) => Math.round(value * 100) / 100
const shortDate = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit' })

// Función PURA: recibe órdenes y "ahora", devuelve métricas. Sin Firebase ni React → fácil de testear.
// Las canceladas NO suman ventas ni productos vendidos (no se cobraron), pero sí cuentan por estado.
export function computeDashboardStats(orders: Order[], now: Date = new Date(), days = 14, topN = 5): DashboardStats {
  const valid = orders.filter((o) => o.status !== 'cancelled')
  const revenue = round2(valid.reduce((acc, o) => acc + o.total, 0))

  // Ventas por día: se arma el rango completo para que los días sin ventas aparezcan en 0.
  const byDay = new Map<string, number>()
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    byDay.set(dayKey(day), 0)
  }
  for (const order of valid) {
    const key = dayKey(order.createdAt)
    if (byDay.has(key)) byDay.set(key, round2((byDay.get(key) ?? 0) + order.total))
  }
  const salesByDay = [...byDay.entries()].map(([date, total]) => {
    const [y, m, d] = date.split('-').map(Number)
    return { date, label: shortDate.format(new Date(y, m - 1, d)), total }
  })

  const ordersByStatus = ORDER_STATUSES.map((status) => ({
    status,
    label: ORDER_STATUS_LABELS[status],
    count: orders.filter((o) => o.status === status).length,
  }))

  const units = new Map<string, { name: string; units: number }>()
  for (const order of valid) {
    for (const item of order.items) {
      const current = units.get(item.productId) ?? { name: item.name, units: 0 }
      units.set(item.productId, { name: item.name, units: current.units + item.quantity })
    }
  }
  const topProducts = [...units.entries()]
    .map(([productId, v]) => ({ productId, ...v }))
    .sort((a, b) => b.units - a.units || a.name.localeCompare(b.name)) // copia nueva: no muta nada
    .slice(0, topN)

  return {
    revenue,
    validOrders: valid.length,
    averageTicket: valid.length > 0 ? round2(revenue / valid.length) : 0,
    pendingOrders: orders.filter((o) => o.status === 'pending').length,
    salesByDay,
    ordersByStatus,
    topProducts,
  }
}
