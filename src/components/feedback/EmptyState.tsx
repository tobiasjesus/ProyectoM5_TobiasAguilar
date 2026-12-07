import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description?: ReactNode
  action?: ReactNode // composición: quien lo usa decide la acción (link, botón...)
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-neutral-300 px-6 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {description && <div className="max-w-md text-neutral-600">{description}</div>}
      {action}
    </div>
  )
}
