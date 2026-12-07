// Carga productos de prueba en Firestore iniciando sesión como ADMIN,
// así la escritura pasa por las reglas de seguridad (nunca se abren las reglas en "modo prueba").
//
// Uso:  node --env-file=.env scripts/seed-products.ts
// Requiere en .env (NO se commitea): las VITE_FIREBASE_* y
//   SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (una cuenta con role 'admin' en users/{uid}).
// Si ya hay productos no hace nada, salvo que se pase --force.

import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { addDoc, collection, getDocs, getFirestore, limit, query, serverTimestamp } from 'firebase/firestore'

type SeedProduct = {
  name: string
  description: string
  price: number
  categoryId: 'remeras' | 'buzos-camperas' | 'pantalones-shorts' | 'calzado' | 'accesorios'
  stock: number
}

const PRODUCTS: SeedProduct[] = [
  { name: 'Remera Dry Fit Running', description: 'Tela liviana que absorbe la transpiración. Ideal para correr.', price: 18999, categoryId: 'remeras', stock: 25 },
  { name: 'Remera Algodón Entrenamiento', description: 'Algodón peinado, corte regular. Para gimnasio y uso diario.', price: 14999, categoryId: 'remeras', stock: 40 },
  { name: 'Remera Térmica Manga Larga', description: 'Primera capa térmica para entrenar en invierno.', price: 23999, categoryId: 'remeras', stock: 12 },
  { name: 'Musculosa Training Pro', description: 'Musculosa de secado rápido con costuras planas.', price: 12999, categoryId: 'remeras', stock: 18 },
  { name: 'Remera Fútbol Titular', description: 'Camiseta de fútbol con tejido respirable.', price: 21999, categoryId: 'remeras', stock: 0 },
  { name: 'Remera Compresión Básica', description: 'Ajuste de compresión que acompaña el movimiento.', price: 19999, categoryId: 'remeras', stock: 9 },
  { name: 'Buzo Canguro Frisa', description: 'Buzo con capucha y bolsillo canguro. Frisa interior.', price: 39999, categoryId: 'buzos-camperas', stock: 15 },
  { name: 'Campera Rompeviento Trail', description: 'Liviana, repelente al agua, se guarda en su propio bolsillo.', price: 54999, categoryId: 'buzos-camperas', stock: 8 },
  { name: 'Buzo Medio Cierre Running', description: 'Buzo técnico con medio cierre para regular la temperatura.', price: 34999, categoryId: 'buzos-camperas', stock: 11 },
  { name: 'Campera Puffer Liviana', description: 'Abrigo liviano con relleno sintético.', price: 79999, categoryId: 'buzos-camperas', stock: 5 },
  { name: 'Buzo Polar Montaña', description: 'Polar suave y abrigado para actividades al aire libre.', price: 32999, categoryId: 'buzos-camperas', stock: 20 },
  { name: 'Campera Deportiva Clásica', description: 'Campera de tela de punto con cierre completo.', price: 44999, categoryId: 'buzos-camperas', stock: 0 },
  { name: 'Short Running 2 en 1', description: 'Short con calza interna y bolsillo para llaves.', price: 17999, categoryId: 'pantalones-shorts', stock: 30 },
  { name: 'Jogger Algodón Puño', description: 'Pantalón jogger con puño elastizado.', price: 29999, categoryId: 'pantalones-shorts', stock: 22 },
  { name: 'Calza Larga Training', description: 'Calza de tiro alto con tela opaca y elastizada.', price: 24999, categoryId: 'pantalones-shorts', stock: 16 },
  { name: 'Short Fútbol Liviano', description: 'Short de fútbol con cintura elástica.', price: 11999, categoryId: 'pantalones-shorts', stock: 35 },
  { name: 'Pantalón Rompeviento', description: 'Pantalón liviano con cierre en tobillos.', price: 36999, categoryId: 'pantalones-shorts', stock: 7 },
  { name: 'Calza Corta Ciclista', description: 'Calza corta para ciclismo y entrenamiento funcional.', price: 15999, categoryId: 'pantalones-shorts', stock: 14 },
  { name: 'Zapatillas Running Amortiguación', description: 'Zapatillas con amortiguación para distancias largas.', price: 129999, categoryId: 'calzado', stock: 10 },
  { name: 'Zapatillas Training Cross', description: 'Base estable para entrenamiento funcional y gimnasio.', price: 109999, categoryId: 'calzado', stock: 6 },
  { name: 'Botines Fútbol 5', description: 'Botines para césped sintético.', price: 89999, categoryId: 'calzado', stock: 12 },
  { name: 'Zapatillas Trail Montaña', description: 'Suela con tacos para terrenos irregulares.', price: 139999, categoryId: 'calzado', stock: 4 },
  { name: 'Ojotas Deportivas', description: 'Ojotas acolchadas para después del entrenamiento.', price: 19999, categoryId: 'calzado', stock: 28 },
  { name: 'Zapatillas Urbanas Clásicas', description: 'Zapatillas cómodas para el día a día.', price: 99999, categoryId: 'calzado', stock: 0 },
  { name: 'Mochila Deportiva 25L', description: 'Mochila con compartimento para calzado.', price: 45999, categoryId: 'accesorios', stock: 13 },
  { name: 'Botella Térmica 750ml', description: 'Mantiene el agua fría por 24 horas.', price: 17999, categoryId: 'accesorios', stock: 50 },
  { name: 'Medias Running Pack x3', description: 'Medias técnicas con refuerzo en talón y puntera.', price: 9999, categoryId: 'accesorios', stock: 60 },
  { name: 'Gorra Running Liviana', description: 'Gorra de secado rápido con visera curva.', price: 12999, categoryId: 'accesorios', stock: 19 },
  { name: 'Bolso Gimnasio Mediano', description: 'Bolso con correa regulable y bolsillo húmedo.', price: 38999, categoryId: 'accesorios', stock: 9 },
  { name: 'Muñequeras Toalla Par', description: 'Muñequeras absorbentes de algodón.', price: 5999, categoryId: 'accesorios', stock: 40 },
]

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Falta la variable de entorno ${name} en .env`)
  return value
}

async function main(): Promise<void> {
  const app = initializeApp({
    apiKey: requireEnv('VITE_FIREBASE_API_KEY'),
    authDomain: requireEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: requireEnv('VITE_FIREBASE_PROJECT_ID'),
    appId: requireEnv('VITE_FIREBASE_APP_ID'),
  })
  const auth = getAuth(app)
  const db = getFirestore(app)

  await signInWithEmailAndPassword(auth, requireEnv('SEED_ADMIN_EMAIL'), requireEnv('SEED_ADMIN_PASSWORD'))
  console.log('Sesión iniciada como admin.')

  const productsRef = collection(db, 'products')
  const existing = await getDocs(query(productsRef, limit(1)))
  if (!existing.empty && !process.argv.includes('--force')) {
    console.log('Ya hay productos cargados. No se agregó nada (usar --force para forzar).')
    await signOut(auth)
    return
  }

  for (const product of PRODUCTS) {
    await addDoc(productsRef, {
      ...product,
      nameLower: product.name.toLowerCase(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
  console.log(`Listo: ${PRODUCTS.length} productos cargados.`)
  await signOut(auth)
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('Error en el seed:', err instanceof Error ? err.message : err)
    process.exit(1)
  })
