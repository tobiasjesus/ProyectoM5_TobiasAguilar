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
