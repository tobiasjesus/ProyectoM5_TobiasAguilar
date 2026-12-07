import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { ProductsContext, type ProductsContextValue } from './productsContext'
import { initialProductsState, productsReducer } from './productsReducer'
import { getProductsPage } from '../../services/productService'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import type { ProductQueryParams } from '../../types/product'

// Coordinador del catálogo: recibe pedidos de la página, actualiza el estado y
// delega la consulta al service. No construye queries ni importa Firestore.
export function ProductsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(productsReducer, initialProductsState)

  // Copia del estado accesible desde callbacks estables (sin recrearlos en cada render).
  // Se actualiza en un efecto: los refs no deben leerse ni escribirse durante el render.
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])
  // Cada consulta nueva incrementa el número: si una respuesta vieja llega tarde
  // (el usuario cambió de filtro), se descarta y no pisa los resultados nuevos.
  const requestIdRef = useRef(0)

  const loadFirstPage = useCallback(async (params: ProductQueryParams) => {
    const requestId = ++requestIdRef.current
    dispatch({ type: 'LOAD_START', payload: params })
    try {
      const page = await getProductsPage(params)
      if (requestId === requestIdRef.current) dispatch({ type: 'LOAD_SUCCESS', payload: page })
    } catch (err: unknown) {
      console.error('[ProductsProvider] Error al cargar productos', err)
      if (requestId === requestIdRef.current) {
        dispatch({ type: 'LOAD_ERROR', payload: getFirestoreErrorMessage(err, 'No pudimos cargar los productos.') })
      }
    }
  }, [])

  const loadMore = useCallback(async () => {
    const current = stateRef.current
    if (current.loading || current.loadingMore || !current.hasMore || !current.cursor) return
    const requestId = requestIdRef.current
    dispatch({ type: 'LOAD_MORE_START' })
    try {
      const page = await getProductsPage(current.params, current.cursor)
      if (requestId === requestIdRef.current) dispatch({ type: 'LOAD_MORE_SUCCESS', payload: page })
    } catch (err: unknown) {
      console.error('[ProductsProvider] Error al cargar más productos', err)
      if (requestId === requestIdRef.current) {
        dispatch({ type: 'LOAD_MORE_ERROR', payload: getFirestoreErrorMessage(err, 'No pudimos cargar más productos.') })
      }
    }
  }, [])

  const retry = useCallback(() => loadFirstPage(stateRef.current.params), [loadFirstPage])

  const reset = useCallback(() => {
    requestIdRef.current++
    dispatch({ type: 'RESET' })
  }, [])

  // Permite mostrar el detalle (o prellenar el form del admin) sin volver a consultar.
  const getCachedProduct = useCallback(
    (id: string) => stateRef.current.products.find((p) => p.id === id),
    [],
  )

  const value = useMemo<ProductsContextValue>(
    () => ({ ...state, loadFirstPage, loadMore, retry, reset, getCachedProduct }),
    [state, loadFirstPage, loadMore, retry, reset, getCachedProduct],
  )

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}
