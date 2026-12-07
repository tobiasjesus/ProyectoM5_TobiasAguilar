import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { CartContext, type CartContextValue } from './cartContext'
import { cartReducer } from './cartReducer'
import { loadCartFromStorage, saveCartToStorage } from './cartStorage'
import { useAuth } from '../../hooks/useAuth'
import type { Product } from '../../types/product'

// Carrito en un context PROPIO (separado de auth): cambia muchísimo más seguido que la
// sesión, y mezclarlos haría re-renderizar todo lo que depende del usuario.
export function CartProvider({ children }: { children: ReactNode }) {
  // Tercer argumento = inicializador lazy: lee localStorage UNA vez, no en cada render.
  const [state, dispatch] = useReducer(cartReducer, undefined, loadCartFromStorage)
  const { user, loading } = useAuth()

  // Cada cambio del carrito se guarda (efecto secundario fuera del reducer, que es puro).
  useEffect(() => {
    saveCartToStorage(state)
  }, [state])

  // Al CERRAR SESIÓN se vacía el carrito: en una compu compartida, el siguiente usuario
  // no debe ver (ni comprar) lo que dejó el anterior. Solo se dispara en la transición
  // "había usuario → no hay", nunca durante la carga inicial.
  const previousUidRef = useRef<string | null>(null)
  useEffect(() => {
    if (loading) return
    const uid = user?.uid ?? null
    if (previousUidRef.current !== null && uid === null) dispatch({ type: 'CLEAR_CART' })
    previousUidRef.current = uid
  }, [user, loading])

  const addItem = useCallback((product: Product) => dispatch({ type: 'ADD_ITEM', payload: product }), [])
  const removeItem = useCallback(
    (productId: string) => dispatch({ type: 'REMOVE_ITEM', payload: { productId } }),
    [],
  )
  const updateQuantity = useCallback(
    (productId: string, quantity: number) => dispatch({ type: 'UPDATE_QUANTITY', payload: { productId, quantity } }),
    [],
  )
  const clearCart = useCallback(() => dispatch({ type: 'CLEAR_CART' }), [])
  const syncProducts = useCallback(
    (products: Product[]) => dispatch({ type: 'SYNC_PRODUCTS', payload: { products } }),
    [],
  )

  const value = useMemo<CartContextValue>(() => {
    const getQuantity = (productId: string) =>
      state.items.find((item) => item.product.id === productId)?.quantity ?? 0
    return {
      items: state.items,
      total: state.total,
      itemCount: state.items.reduce((acc, item) => acc + item.quantity, 0),
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      syncProducts,
      getQuantity,
    }
  }, [state, addItem, removeItem, updateQuantity, clearCart, syncProducts])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
