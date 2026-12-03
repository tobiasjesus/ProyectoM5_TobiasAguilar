import logo from './assets/logo-vestuario.png'

// Pantalla provisoria del setup: verifica que React 18 + Tailwind + assets funcionan
// y permite hacer un deploy temprano en Vercel. Se reemplaza por el router en la Etapa 2.
function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-ink p-4 text-center">
      <img src={logo} alt="El Vestuario Deportes" className="h-24 w-auto" />
      <p className="text-white">Tienda online en construcción</p>
      <button
        type="button"
        className="rounded-md bg-brand-500 px-5 py-2 font-semibold text-ink hover:bg-brand-400"
      >
        Próximamente
      </button>
    </main>
  )
}

export default App
