import { createContext } from 'react'
import type { Product, ProductQueryParams } from '../../types/product'
import type { ProductsState } from './productsReducer'

export interface ProductsContextValue extends ProductsState {
  loadFirstPage: (params: ProductQueryParams) => Promise<void>
  loadMore: () => Promise<void>
  retry: () => Promise<void>
  reset: () => void
  getCachedProduct: (id: string) => Product | undefined
}

export const ProductsContext = createContext<ProductsContextValue | null>(null)
