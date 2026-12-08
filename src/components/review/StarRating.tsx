// Estrellas de solo lectura. El texto accesible dice el valor ("4,5 de 5 estrellas"),
// las estrellas dibujadas son decorativas (aria-hidden).
export function StarRating({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' }) {
  const rounded = Math.round(value)
  const label = `${value.toLocaleString('es-AR', { maximumFractionDigits: 1 })} de 5 estrellas`
  return (
    <span role="img" aria-label={label} className={`inline-flex ${size === 'sm' ? 'text-sm' : 'text-xl'}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} aria-hidden="true" className={star <= rounded ? 'text-brand-500' : 'text-neutral-300'}>
          ★
        </span>
      ))}
    </span>
  )
}
