import { Suspense } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LoadingState } from '../../components/feedback/LoadingState'
import { useAuth } from '../../hooks/useAuth'
import logo from '../../assets/logo-vestuario.png'

const ADMIN_LINKS = [
  { to: '/admin/products', label: 'Productos' },
  { to: '/admin/orders', label: 'Órdenes' },
  { to: '/admin/dashboard', label: 'Dashboard' },
] as const

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-500 text-ink' : 'text-neutral-200 hover:bg-white/10'
  }`

// Layout DIFERENCIADO del panel de administración (requisito de la consigna):
// barra lateral propia en desktop y barra superior desplazable en mobile.
// Solo se monta dentro de <AdminRoute>, así que acá el usuario ya es admin.
export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col bg-neutral-100 md:flex-row">
      <aside className="bg-neutral-900 text-white md:flex md:w-60 md:shrink-0 md:flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:flex-col md:items-start md:py-6">
          <Link to="/admin/products" className="flex items-center gap-2">
            <img src={logo} alt="" className="h-8 w-auto" />
            <span className="rounded bg-brand-500 px-2 py-0.5 text-xs font-bold uppercase text-ink">Admin</span>
          </Link>
          {/* En mobile, accesos rápidos en la barra superior (en desktop están abajo). */}
          <div className="flex items-center gap-3 text-sm md:hidden">
            <Link to="/" className="text-brand-400 hover:underline">
              Tienda
            </Link>
            <button type="button" onClick={handleLogout} className="text-neutral-200 hover:underline">
              Salir
            </button>
          </div>
        </div>
        <nav aria-label="Navegación del panel" className="overflow-x-auto px-2 pb-2 md:flex-1 md:pb-0">
          <ul className="flex gap-1 md:flex-col">
            {ADMIN_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className={linkClass}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden border-t border-white/10 px-4 py-4 text-sm md:block">
          <p className="truncate text-neutral-300">{user?.email}</p>
          <div className="mt-2 flex flex-col gap-1">
            <Link to="/" className="text-brand-400 hover:underline">
              Ver la tienda
            </Link>
            <button type="button" onClick={handleLogout} className="text-left text-neutral-200 hover:underline">
              Cerrar sesión
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8">
        {/* Suspense interno: al cambiar de sección solo "carga" el contenido, la barra queda fija */}
        <Suspense fallback={<LoadingState message="Cargando…" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
