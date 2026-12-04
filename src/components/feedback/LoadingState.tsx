// Estado de carga compartido. aria-live="polite" avisa a los lectores de pantalla
// sin interrumpir lo que estén leyendo.
export function LoadingState({ message = 'Cargando…', fullScreen = false }: { message?: string; fullScreen?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 p-8 text-neutral-600 ${fullScreen ? 'min-h-[60vh]' : ''}`}
    >
      <span
        aria-hidden="true"
        className="size-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"
      />
      <p>{message}</p>
    </div>
  )
}
