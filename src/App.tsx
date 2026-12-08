import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from './components/layout/MainLayout'
import { ProtectedRoute } from './components/routing/ProtectedRoute'
import { AdminRoute } from './components/routing/AdminRoute'
import { LoadingState } from './components/feedback/LoadingState'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProductsPage } from './pages/ProductsPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { CheckoutSuccessPage } from './pages/CheckoutSuccessPage'
import { OrdersPage } from './pages/OrdersPage'
import { OrderDetailPage } from './pages/OrderDetailPage'

// Code splitting: el panel admin se descarga SOLO cuando un admin entra a /admin.
// Un cliente nunca baja ese código (bundle inicial más chico). lazy() espera un
// export default, por eso se adapta el export con nombre.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })),
)
const AdminProductNewPage = lazy(() =>
  import('./pages/admin/AdminProductNewPage').then((m) => ({ default: m.AdminProductNewPage })),
)
const AdminProductEditPage = lazy(() =>
  import('./pages/admin/AdminProductEditPage').then((m) => ({ default: m.AdminProductEditPage })),
)
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })))
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)

// Mapa de rutas: la protección se define UNA vez acá (en el router),
// no dentro de cada página. Los guards usan <Outlet /> para renderizar las rutas hijas.
export default function App() {
  return (
    <Routes>
      {/* Experiencia de la tienda (customer y visitantes) */}
      <Route element={<MainLayout />}>
        {/* Públicas */}
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Requieren sesión (cualquier rol) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/checkout/success/:orderId" element={<CheckoutSuccessPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:orderId" element={<OrderDetailPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Panel de administración: guard de rol + layout diferenciado */}
      <Route path="/admin" element={<AdminRoute />}>
        <Route
          element={
            <Suspense fallback={<LoadingState message="Cargando panel…" fullScreen />}>
              <AdminLayout />
            </Suspense>
          }
        >
          <Route index element={<Navigate to="products" replace />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="products/new" element={<AdminProductNewPage />} />
          <Route path="products/:id/edit" element={<AdminProductEditPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
