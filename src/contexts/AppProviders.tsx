import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { ProductsProvider } from './products/ProductsProvider'
import { CartProvider } from './cart/CartProvider'

// Composición de providers en un solo lugar (evita el "provider hell" en main.tsx).
// El ORDEN importa: un provider debe estar por encima de todo lo que lo consume.
//  1. BrowserRouter: toda la app (incluidos los providers) puede necesitar navegar.
//  2. AuthProvider: el resto del estado puede depender de quién es el usuario.
//  3. ProductsProvider: catálogo (no depende del carrito).
//  4. CartProvider: va debajo de AuthProvider porque USA useAuth() (vacía el carrito al
//     cerrar sesión). Si estuviera arriba, useAuth() lanzaría el error del guard.
// Nunca se montan providers dentro de una página: el estado se perdería al navegar.
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProductsProvider>
          <CartProvider>{children}</CartProvider>
        </ProductsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
