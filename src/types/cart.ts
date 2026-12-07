import type { Product } from './product'

// El carrito vive solo en el frontend (Context + useReducer + localStorage).
export interface CartItem {
  product: Product
  quantity: number // siempre > 0 (si llega a 0, el item se elimina)
  addedAt: Date
}

export interface CartState {
  items: CartItem[]
  total: number // SIEMPRE derivado de items, nunca acumulado a mano
}

// Unión discriminada: el campo "type" le dice a TypeScript qué "payload" trae cada acción,
// y el switch del reducer queda verificado en tiempo de compilación.
export type CartAction =
  | { type: 'ADD_ITEM'; payload: Product }
  | { type: 'REMOVE_ITEM'; payload: { productId: string } }
  | { type: 'UPDATE_QUANTITY'; payload: { productId: string; quantity: number } }
  | { type: 'CLEAR_CART' }
  // Reemplaza los productos del carrito por su versión actual de Firestore (checkout):
  // actualiza precio/stock, ajusta cantidades y quita los que ya no existen o no tienen stock.
  | { type: 'SYNC_PRODUCTS'; payload: { products: Product[] } }
