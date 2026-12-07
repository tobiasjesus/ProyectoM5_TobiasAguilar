import { useCallback, useEffect, useState } from 'react'

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: unknown }
  | { status: 'success'; data: T }

interface StoredResult<T> {
  load: () => Promise<T>
  attempt: number
  state: AsyncState<T>
}

// Ejecuta una carga asíncrona (ej: leer órdenes) y expone loading / error / success + retry.
// "load" debe venir memoizada con useCallback: cuando cambia (otro id), se vuelve a cargar.
// El estado de "cargando" se DERIVA (si el resultado guardado no es de esta carga/intento),
// así no hace falta llamar setState sincrónicamente dentro del efecto.
export function useAsync<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<StoredResult<T> | null>(null)

  useEffect(() => {
    let cancelled = false // si el componente cambia de carga, la respuesta vieja se descarta
    load()
      .then((data) => {
        if (!cancelled) setResult({ load, attempt, state: { status: 'success', data } })
      })
      .catch((error: unknown) => {
        console.error('[useAsync] Error en la carga', error)
        if (!cancelled) setResult({ load, attempt, state: { status: 'error', error } })
      })
    return () => {
      cancelled = true
    }
  }, [load, attempt])

  const state: AsyncState<T> =
    result && result.load === load && result.attempt === attempt ? result.state : { status: 'loading' }
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return { state, retry }
}
