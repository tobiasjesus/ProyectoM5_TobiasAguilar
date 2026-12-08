// Número destacado: para un solo valor, una tarjeta es más clara que un gráfico.
export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-white p-4 shadow-sm">
      <p className="text-sm text-neutral-600">{label}</p>
      <p className="text-2xl font-extrabold text-ink">{value}</p>
      {hint && <p className="text-xs text-neutral-500">{hint}</p>}
    </div>
  )
}
