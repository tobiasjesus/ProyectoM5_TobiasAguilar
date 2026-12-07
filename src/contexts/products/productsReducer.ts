import type { Product, ProductCursor, ProductPage, ProductQueryParams } from '../../types/product'

export interface ProductsState {
  products: Product[]
  params: ProductQueryParams
  loading: boolean // primera página
  loadingMore: boolean // páginas siguientes ("Cargar más")
  error: string | null
  loadMoreError: string | null
  cursor: ProductCursor | null
  hasMore: boolean
}

export type ProductsAction =
  | { type: 'LOAD_START'; payload: ProductQueryParams }
  | { type: 'LOAD_SUCCESS'; payload: ProductPage }
  | { type: 'LOAD_ERROR'; payload: string }
  | { type: 'LOAD_MORE_START' }
  | { type: 'LOAD_MORE_SUCCESS'; payload: ProductPage }
  | { type: 'LOAD_MORE_ERROR'; payload: string }
  | { type: 'RESET' }

export const initialProductsState: ProductsState = {
  products: [],
  params: {},
  loading: false,
  loadingMore: false,
  error: null,
  loadMoreError: null,
  cursor: null,
  hasMore: false,
}

// Reducer puro: mismo estado + misma acción = mismo resultado, sin mutar.
export function productsReducer(state: ProductsState, action: ProductsAction): ProductsState {
  switch (action.type) {
    case 'LOAD_START':
      // Filtro o búsqueda nuevos = catálogo nuevo: se vacía la lista y se descarta el cursor.
      return { ...initialProductsState, params: action.payload, loading: true, hasMore: true }
    case 'LOAD_SUCCESS':
      return {
        ...state,
        loading: false,
        products: action.payload.products,
        cursor: action.payload.cursor,
        hasMore: action.payload.hasMore,
      }
    case 'LOAD_ERROR':
      return { ...state, loading: false, error: action.payload, hasMore: false }
    case 'LOAD_MORE_START':
      return { ...state, loadingMore: true, loadMoreError: null }
    case 'LOAD_MORE_SUCCESS': {
      // Concatenar sin duplicados (por id), por si una respuesta llega dos veces.
      const knownIds = new Set(state.products.map((p) => p.id))
      const newProducts = action.payload.products.filter((p) => !knownIds.has(p.id))
      return {
        ...state,
        loadingMore: false,
        products: [...state.products, ...newProducts],
        cursor: action.payload.cursor ?? state.cursor,
        hasMore: action.payload.hasMore,
      }
    }
    case 'LOAD_MORE_ERROR':
      // Los productos ya cargados se conservan; el error se muestra junto al botón.
      return { ...state, loadingMore: false, loadMoreError: action.payload }
    case 'RESET':
      return initialProductsState
    default:
      return state
  }
}
