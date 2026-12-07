import type { Product } from '../types/product'
import type { AppUser } from '../types/auth'

// Datos de prueba reutilizables. "overrides" permite cambiar solo lo que importa en cada test.
export function productFixture(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Remera Dry Fit',
    description: 'Remera de prueba',
    price: 1000,
    categoryId: 'remeras',
    stock: 5,
    createdAt: new Date('2026-12-01T10:00:00Z'),
    updatedAt: new Date('2026-12-01T10:00:00Z'),
    ...overrides,
  }
}

export const customerFixture: AppUser = {
  uid: 'uid-customer',
  email: 'cliente@test.com',
  displayName: 'Cliente',
  role: 'customer',
}

export const adminFixture: AppUser = {
  uid: 'uid-admin',
  email: 'admin@test.com',
  displayName: 'Admin',
  role: 'admin',
}
