import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { ProductsProvider } from './products/ProductsProvider'

// Composición de providers en un solo lugar (evita el "provider hell" en main.tsx).
// El ORDEN importa: un provider debe estar por encima de todo lo que lo consume.
//  1. BrowserRouter: toda la app (incluidos los providers) puede necesitar navegar.
//  2. AuthProvider: el resto del estado puede depender de quién es el usuario.
//  3. ProductsProvider y CartProvider (se agregan en las etapas 3 y 4) van debajo,
//     porque pertenecen a otras áreas del estado y pueden consumir useAuth().
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProductsProvider>{children}</ProductsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
