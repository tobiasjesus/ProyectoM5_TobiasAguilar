// Enteros sin decimales ($ 15.999); si hay centavos, siempre 2 ($ 1.234,50). Nunca se redondea.
const integerPriceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})
const decimalPriceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatPrice(value: number): string {
  return Number.isInteger(value) ? integerPriceFormatter.format(value) : decimalPriceFormatter.format(value)
}

export function formatDate(value: Date): string {
  return dateFormatter.format(value)
}

// Número corto y legible para mostrar (el id completo de Firestore tiene 20 caracteres).
export function formatOrderNumber(orderId: string): string {
  return `#${orderId.slice(0, 8).toUpperCase()}`
}
