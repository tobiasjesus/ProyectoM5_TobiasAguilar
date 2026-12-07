import type { CartAction, CartItem, CartState } from '../../types/cart'

export const initialCartState: CartState = { items: [], total: 0 }

// El total SIEMPRE se recalcula desde los items (nunca se suma/resta sobre state.total):
// así es imposible que quede desincronizado. Se redondea a 2 decimales por los errores
// de punto flotante (0.1 + 0.2 = 0.30000000000000004).
export function calculateTotal(items: CartItem[]): number {
  const sum = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0)
  return Math.round(sum * 100) / 100
}

function withTotal(items: CartItem[]): CartState {
  return { items, total: calculateTotal(items) }
}

// Reducer PURO: mismo estado + misma acción → mismo resultado. No muta el estado
// (crea arrays/objetos nuevos), no lee localStorage ni la hora "real" salvo addedAt.
// Si una acción no cambia nada, devuelve el MISMO objeto: React evita re-renderizar.
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const product = action.payload
      if (product.stock <= 0) return state // sin stock: no se agrega

      const existing = state.items.find((item) => item.product.id === product.id)
      if (!existing) {
        return withTotal([...state.items, { product, quantity: 1, addedAt: new Date() }])
      }
      if (existing.quantity >= product.stock) return state // ya está en el máximo
      return withTotal(
        state.items.map((item) =>
          // Se guarda el producto recibido (precio/stock más recientes).
          item.product.id === product.id ? { ...item, product, quantity: item.quantity + 1 } : item,
        ),
      )
    }

    case 'REMOVE_ITEM': {
      const { productId } = action.payload
      if (!state.items.some((item) => item.product.id === productId)) return state
      return withTotal(state.items.filter((item) => item.product.id !== productId))
    }

    case 'UPDATE_QUANTITY': {
      const { productId, quantity } = action.payload
      const existing = state.items.find((item) => item.product.id === productId)
      if (!existing || !Number.isFinite(quantity)) return state

      const wanted = Math.floor(quantity)
      if (wanted <= 0) return withTotal(state.items.filter((item) => item.product.id !== productId))

      const next = Math.min(wanted, existing.product.stock) // nunca más que el stock
      if (next === existing.quantity) return state
      return withTotal(
        state.items.map((item) => (item.product.id === productId ? { ...item, quantity: next } : item)),
      )
    }

    case 'SYNC_PRODUCTS': {
      const fresh = new Map(action.payload.products.map((p) => [p.id, p]))
      const items = state.items.flatMap((item) => {
        const product = fresh.get(item.product.id)
        if (!product || product.stock <= 0) return [] // borrado o sin stock: se quita
        return [{ ...item, product, quantity: Math.min(item.quantity, product.stock) }]
      })
      return withTotal(items)
    }

    case 'CLEAR_CART':
      return state.items.length === 0 ? state : initialCartState

    default: {
      // Exhaustividad: si se agrega una acción nueva al tipo y no se maneja acá, TS marca error.
      const unhandled: never = action
      return unhandled
    }
  }
}
