import { RATINGS } from '../../types/review'

interface StarInputProps {
  value: number // 0 = sin elegir
  onChange: (value: number) => void
  error?: string
  disabled?: boolean
}

const LABELS = ['', 'Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente']

// Grupo de radios nativos (accesible con teclado: flechas) dibujados como estrellas.
export function StarInput({ value, onChange, error, disabled = false }: StarInputProps) {
  return (
    <fieldset className="flex flex-col gap-1" aria-describedby={error ? 'rating-error' : undefined}>
      <legend className="text-sm font-medium">Tu puntuación</legend>
      <div className="flex items-center gap-1">
        {RATINGS.map((star) => (
          <label key={star} className={`cursor-pointer text-3xl leading-none ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}>
            <input
              type="radio"
              name="rating"
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              disabled={disabled}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={`rounded peer-focus-visible:outline-2 peer-focus-visible:outline-brand-700 ${
                star <= value ? 'text-brand-500' : 'text-neutral-300 hover:text-brand-400'
              }`}
            >
              ★
            </span>
            <span className="sr-only">{`${star} ${star === 1 ? 'estrella' : 'estrellas'} (${LABELS[star]})`}</span>
          </label>
        ))}
        {value > 0 && <span className="ml-2 text-sm text-neutral-600">{LABELS[value]}</span>}
      </div>
      {error && (
        <p id="rating-error" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  )
}
