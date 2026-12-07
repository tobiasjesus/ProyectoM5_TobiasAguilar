// Se ejecuta antes de cada archivo de test.
// Agrega matchers de DOM a expect (toBeInTheDocument, toBeDisabled, ...).
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup() // desmonta lo renderizado
  localStorage.clear() // cada test arranca con el storage vacío
})
