interface QuantitySelectorProps {
  quantity: number
  max: number
  label: string // nombre del producto, para que el lector de pantalla sepa de qué cantidad se trata
  onChange: (quantity: number) => void
}

const stepButton =
  'flex size-9 items-center justify-center text-lg font-bold hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-brand-700'

// Presentacional y controlado: no sabe nada del carrito, solo avisa el nuevo valor.
// Bajar de 1 no está permitido acá: para quitar el producto está el botón "Eliminar".
export function QuantitySelector({ quantity, max, label, onChange }: QuantitySelectorProps) {
  return (
    <div className="inline-flex items-center rounded-md border border-neutral-300" role="group" aria-label={`Cantidad de ${label}`}>
      <button
        type="button"
        className={stepButton}
        onClick={() => onChange(quantity - 1)}
        disabled={quantity <= 1}
        aria-label={`Restar una unidad de ${label}`}
      >
        −
      </button>
      <span className="min-w-8 text-center font-semibold" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={stepButton}
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= max}
        aria-label={`Sumar una unidad de ${label}`}
      >
        +
      </button>
    </div>
  )
}
