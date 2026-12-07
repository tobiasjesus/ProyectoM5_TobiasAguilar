const priceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatPrice(value: number): string {
  return priceFormatter.format(value)
}

export function formatDate(value: Date): string {
  return dateFormatter.format(value)
}

// Número corto y legible para mostrar (el id completo de Firestore tiene 20 caracteres).
export function formatOrderNumber(orderId: string): string {
  return `#${orderId.slice(0, 8).toUpperCase()}`
}
