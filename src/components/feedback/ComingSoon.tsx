// Marcador temporal para rutas que se implementan en etapas siguientes.
// Permite probar el router y los guards antes de tener todas las páginas.
export function ComingSoon({ title }: { title: string }) {
  return (
    <section className="py-12 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-neutral-600">Sección en construcción.</p>
    </section>
  )
}
