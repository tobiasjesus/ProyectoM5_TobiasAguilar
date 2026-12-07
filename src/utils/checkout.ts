import type { CartItem } from '../types/cart'
import type { Product } from '../types/product'
import type { OrderItemSnapshot } from '../types/order'

// Diferencias entre lo que el usuario tiene en el carrito (guardado en su navegador,
// puede tener días) y el estado ACTUAL del producto en Firestore.
export type CartIssue =
  | { kind: 'removed'; productId: string; name: string }
  | { kind: 'out-of-stock'; productId: string; name: string }
  | { kind: 'insufficient-stock'; productId: string; name: string; available: number }
  | { kind: 'price-changed'; productId: string; name: string; oldPrice: number; newPrice: number }

// Función PURA (sin Firebase): recibe el carrito y los productos frescos y lista los problemas.
// "fresh" contiene null para los productos que ya no existen.
export function findCartIssues(items: CartItem[], fresh: Map<string, Product | null>): CartIssue[] {
  const issues: CartIssue[] = []
  for (const { product, quantity } of items) {
    const current = fresh.get(product.id) ?? null
    const base = { productId: product.id, name: product.name }
    if (!current) issues.push({ kind: 'removed', ...base })
    else if (current.stock <= 0) issues.push({ kind: 'out-of-stock', ...base })
    else {
      if (current.stock < quantity) issues.push({ kind: 'insufficient-stock', ...base, available: current.stock })
      if (current.price !== product.price) {
        issues.push({ kind: 'price-changed', ...base, oldPrice: product.price, newPrice: current.price })
      }
    }
  }
  return issues
}

export function describeCartIssue(issue: CartIssue, formatPrice: (value: number) => string): string {
  switch (issue.kind) {
    case 'removed':
      return `"${issue.name}" ya no está disponible y se quitó del carrito.`
    case 'out-of-stock':
      return `"${issue.name}" se quedó sin stock y se quitó del carrito.`
    case 'insufficient-stock':
      return `De "${issue.name}" quedan ${issue.available} unidades: ajustamos la cantidad.`
    case 'price-changed':
      return `"${issue.name}" cambió de precio: ${formatPrice(issue.oldPrice)} → ${formatPrice(issue.newPrice)}.`
  }
}

// Arma la "foto" de cada ítem para guardar en la orden (desnormalización).
export function buildOrderItems(items: CartItem[]): OrderItemSnapshot[] {
  return items.map(({ product, quantity }) => ({
    productId: product.id,
    name: product.name,
    priceAtPurchase: product.price,
    quantity,
  }))
}

export function calculateOrderTotal(items: OrderItemSnapshot[]): number {
  const sum = items.reduce((acc, item) => acc + item.priceAtPurchase * item.quantity, 0)
  return Math.round(sum * 100) / 100
}
