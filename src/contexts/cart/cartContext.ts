import { createContext } from 'react'
import type { CartItem } from '../../types/cart'
import type { Product } from '../../types/product'

export interface CartContextValue {
  items: CartItem[]
  total: number
  itemCount: number // unidades totales (para el badge del header)
  addItem: (product: Product) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  syncProducts: (products: Product[]) => void
  getQuantity: (productId: string) => number
}

export const CartContext = createContext<CartContextValue | null>(null)
