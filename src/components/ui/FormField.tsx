import type { InputHTMLAttributes } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
}

// Input con label asociado (htmlFor/id) y error accesible (aria-invalid + aria-describedby):
// un lector de pantalla anuncia el error cuando el usuario llega al campo.
export function FormField({ id, label, error, className = '', ...inputProps }: FormFieldProps) {
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={[
          'rounded-md border px-3 py-2 text-base outline-none transition-colors',
          'focus:border-brand-700 focus:ring-2 focus:ring-brand-500/40',
          'disabled:bg-neutral-100',
          error ? 'border-red-700' : 'border-neutral-300',
          className,
        ].join(' ')}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
