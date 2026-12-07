import { useEffect, useState } from 'react'

// Devuelve "value" recién cuando dejó de cambiar durante "delayMs".
// Si el valor cambia antes, el cleanup cancela el timer anterior (clearTimeout):
// escribir "remera" dispara UNA consulta, no seis.
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timerId = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(timerId)
  }, [value, delayMs])

  return debounced
}
