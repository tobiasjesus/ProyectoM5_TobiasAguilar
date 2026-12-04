import { Outlet } from 'react-router-dom'
import { Header } from './Header'

// Se calcula una vez al cargar el módulo (no en cada render: el render debe ser puro).
const CURRENT_YEAR = new Date().getFullYear()

// Layout de la tienda (customer y visitantes). <Outlet /> es donde React Router
// renderiza la página de la ruta hija.
export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="bg-ink px-4 py-4 text-center text-sm text-neutral-300">
        © {CURRENT_YEAR} El Vestuario Deportes
      </footer>
    </div>
  )
}
