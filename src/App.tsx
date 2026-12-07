import { Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from './components/layout/MainLayout'
import { ProtectedRoute } from './components/routing/ProtectedRoute'
import { AdminRoute } from './components/routing/AdminRoute'
import { ComingSoon } from './components/feedback/ComingSoon'
import { AdminLayout } from './pages/admin/AdminLayout'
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
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="products" replace />} />
          <Route path="products" element={<ComingSoon title="Productos (admin)" />} />
          <Route path="products/new" element={<ComingSoon title="Nuevo producto" />} />
          <Route path="products/:id/edit" element={<ComingSoon title="Editar producto" />} />
          <Route path="orders" element={<ComingSoon title="Órdenes (admin)" />} />
          <Route path="dashboard" element={<ComingSoon title="Dashboard" />} />
        </Route>
      </Route>
    </Routes>
  )
}
