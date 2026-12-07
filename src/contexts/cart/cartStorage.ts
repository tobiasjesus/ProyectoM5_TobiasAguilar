import { isCategoryId } from '../../types/category'
import type { CartItem, CartState } from '../../types/cart'
import { calculateTotal, initialCartState } from './cartReducer'

export const CART_STORAGE_KEY = 'cart'

// localStorage guarda TEXTO: las fechas vuelven como string y cualquiera puede editar
// el valor desde DevTools. Por eso todo lo que se lee se trata como "unknown" y se valida.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toDate(value: unknown): Date | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function parseItem(raw: unknown): CartItem | null {
  if (!isRecord(raw) || !isRecord(raw.product)) return null
  const p = raw.product
  const createdAt = toDate(p.createdAt)
  const updatedAt = toDate(p.updatedAt)
  const addedAt = toDate(raw.addedAt)
  if (
    typeof p.id !== 'string' ||
    typeof p.name !== 'string' ||
    typeof p.description !== 'string' ||
    typeof p.price !== 'number' ||
    p.price <= 0 ||
    typeof p.stock !== 'number' ||
    p.stock < 1 ||
    !isCategoryId(p.categoryId) ||
    (p.imageUrl !== undefined && typeof p.imageUrl !== 'string') ||
    typeof raw.quantity !== 'number' ||
    !Number.isInteger(raw.quantity) ||
    raw.quantity <= 0 ||
    !createdAt ||
    !updatedAt ||
    !addedAt
  ) {
    return null
  }
  return {
    product: {
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.price,
      stock: p.stock,
      categoryId: p.categoryId,
      ...(typeof p.imageUrl === 'string' ? { imageUrl: p.imageUrl } : {}),
      createdAt,
      updatedAt,
    },
    quantity: Math.min(raw.quantity, p.stock), // nunca más que el stock guardado
    addedAt,
  }
}

// Inicializador LAZY de useReducer: se ejecuta una sola vez al montar el provider.
// Ante cualquier problema (JSON roto, datos inválidos, localStorage bloqueado) arranca vacío.
export function loadCartFromStorage(): CartState {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return initialCartState
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || !Array.isArray(parsed.items)) return initialCartState
    const items = parsed.items.map(parseItem).filter((item): item is CartItem => item !== null)
    // El total NO se confía del storage: se recalcula.
    return { items, total: calculateTotal(items) }
  } catch {
    return initialCartState
  }
}

export function saveCartToStorage(state: CartState): void {
  try {
    // Solo se guardan los items (el total es derivado). JSON convierte Date → string ISO.
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: state.items }))
  } catch {
    // Modo privado o cuota llena: el carrito sigue funcionando en memoria.
  }
}
