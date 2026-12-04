import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Único punto de inicialización de Firebase en toda la app.
// La configuración se lee de variables de entorno VITE_ (archivo .env en local,
// Settings > Environment Variables en Vercel). Es configuración pública:
// la seguridad real de los datos la dan las reglas de Firestore.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Falla temprano y con un mensaje claro si falta alguna variable
// (error típico: .env incompleto en local o variables sin cargar en Vercel).
const missingKeys = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key)

if (missingKeys.length > 0) {
  throw new Error(
    `Faltan variables de entorno de Firebase: ${missingKeys.join(', ')}. ` +
      'Revisá el archivo .env (local) o las Environment Variables de Vercel.',
  )
}

export const firebaseApp = initializeApp(firebaseConfig)
export const auth = getAuth(firebaseApp) // identidad (login, sesión)
export const db = getFirestore(firebaseApp) // base de datos (productos, órdenes, users)
