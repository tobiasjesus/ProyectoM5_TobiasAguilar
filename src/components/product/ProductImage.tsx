import { CATEGORY_LABELS, type CategoryId } from '../../types/category'

interface ProductImageProps {
  imageUrl?: string
  name: string
  categoryId: CategoryId
  className?: string
  compact?: boolean // miniaturas (carrito, tabla del admin): solo "EV", sin la categoría
}

// Imagen del producto (URL pública de S3) o un placeholder de marca si todavía no tiene foto.
export function ProductImage({ imageUrl, name, categoryId, className = '', compact = false }: ProductImageProps) {
  if (imageUrl) {
    return <img src={imageUrl} alt={name} loading="lazy" className={`aspect-square w-full object-cover ${className}`} />
  }
  return (
    <div
      role="img"
      aria-label={`${name} (sin foto)`}
      className={`flex aspect-square w-full flex-col items-center justify-center gap-1 bg-neutral-900 text-center ${className}`}
    >
      <span aria-hidden="true" className={`font-black text-brand-500 ${compact ? 'text-base' : 'text-4xl'}`}>
        EV
      </span>
      {!compact && (
        <span aria-hidden="true" className="text-xs uppercase tracking-wider text-neutral-400">
          {CATEGORY_LABELS[categoryId]}
        </span>
      )}
    </div>
  )
}
