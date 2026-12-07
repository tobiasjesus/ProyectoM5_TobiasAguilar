import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import logo from '../../assets/logo-vestuario.png'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 text-sm font-medium transition-colors md:inline-block ${
    isActive ? 'bg-brand-500 text-ink' : 'text-white hover:bg-white/10'
  }`

// Header de la tienda (experiencia customer). Mobile-first: en pantallas chicas
// la navegación se abre con un botón; desde "md" se muestra siempre en línea.
export function Header() {
  const { user, loading, logout } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  async function handleLogout() {
    closeMenu()
    await logout()
    navigate('/')
  }

  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" onClick={closeMenu} className="shrink-0" aria-label="El Vestuario Deportes, inicio">
          <img src={logo} alt="" className="h-10 w-auto" />
        </Link>

        <button
          type="button"
          className="rounded-md p-2 hover:bg-white/10 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true" className="block text-2xl leading-none">
            {menuOpen ? '✕' : '☰'}
          </span>
        </button>

        <nav
          id="main-nav"
          aria-label="Navegación principal"
          className={`${menuOpen ? 'block' : 'hidden'} absolute inset-x-0 top-16 z-20 bg-ink px-4 pb-4 md:static md:block md:p-0`}
        >
          <ul className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
            <li>
              <NavLink to="/products" className={navLinkClass} onClick={closeMenu}>
                Productos
              </NavLink>
            </li>
            <li>
              {/* Visible también sin sesión: /cart está protegida, así que pide login y después vuelve. */}
              <NavLink to="/cart" className={navLinkClass} onClick={closeMenu} aria-label={`Carrito, ${itemCount} ${itemCount === 1 ? 'producto' : 'productos'}`}>
                <span aria-hidden="true">Carrito</span>
                {itemCount > 0 && (
                  <span aria-hidden="true" className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-ink">
                    {itemCount}
                  </span>
                )}
              </NavLink>
            </li>
            {/* Mostrar el link según el rol es UX, NO seguridad (eso lo hacen AdminRoute y las reglas). */}
            {user?.role === 'admin' && (
              <li>
                <NavLink to="/admin/products" className={navLinkClass} onClick={closeMenu}>
                  Panel admin
                </NavLink>
              </li>
            )}
            {!loading && user && (
              <>
                <li>
                  <NavLink to="/orders" className={navLinkClass} onClick={closeMenu}>
                    Mis órdenes
                  </NavLink>
                </li>
                <li className="px-3 py-2 text-sm text-neutral-300">Hola, {user.displayName}</li>
                <li>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-md px-3 py-2 text-left text-sm font-medium text-white hover:bg-white/10"
                  >
                    Cerrar sesión
                  </button>
                </li>
              </>
            )}
            {!loading && !user && (
              <>
                <li>
                  <NavLink to="/login" className={navLinkClass} onClick={closeMenu}>
                    Ingresar
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/signup" className={navLinkClass} onClick={closeMenu}>
                    Crear cuenta
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  )
}
