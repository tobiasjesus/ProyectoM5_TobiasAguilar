import type { ReactNode } from 'react'

type AlertVariant = 'error' | 'success' | 'info'

const VARIANT_CLASSES: Record<AlertVariant, string> = {
  error: 'border-red-300 bg-red-50 text-red-800',
  success: 'border-green-300 bg-green-50 text-green-800',
  info: 'border-neutral-300 bg-neutral-50 text-ink',
}

// role="alert" hace que los lectores de pantalla anuncien el mensaje al aparecer.
export function Alert({ variant = 'error', children }: { variant?: AlertVariant; children: ReactNode }) {
  return (
    <div role={variant === 'error' ? 'alert' : 'status'} className={`rounded-md border px-4 py-3 text-sm ${VARIANT_CLASSES[variant]}`}>
      {children}
    </div>
  )
}
