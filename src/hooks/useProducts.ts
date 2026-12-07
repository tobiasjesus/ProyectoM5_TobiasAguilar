import { useContext } from 'react'
import { ProductsContext, type ProductsContextValue } from '../contexts/products/productsContext'

export function useProducts(): ProductsContextValue {
  const context = useContext(ProductsContext)
  if (!context) {
    throw new Error('useProducts debe usarse dentro de <ProductsProvider>')
  }
  return context
}
