import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { auth } from './firebase'
import type { AuthIdentity } from '../types/auth'

// Capa de servicio de autenticación: único lugar que usa el SDK de Firebase Auth.
// El AuthContext consume estas funciones y nunca importa 'firebase/auth'.

function toIdentity(user: User): AuthIdentity {
  return { uid: user.uid, email: user.email ?? '', displayName: user.displayName }
}

// Suscripción al estado de sesión (patrón Observer). Devuelve la función
// para desuscribirse, que el useEffect usa como cleanup.
export function subscribeToAuthChanges(
  callback: (identity: AuthIdentity | null) => void,
): () => void {
  return onAuthStateChanged(auth, (user) => callback(user ? toIdentity(user) : null))
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(user, { displayName })
}

export async function loginWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email, password)
}

export async function loginWithGooglePopup(): Promise<void> {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' }) // permite elegir cuenta
  await signInWithPopup(auth, provider)
}

export async function logoutUser(): Promise<void> {
  await signOut(auth)
}

// ID token (JWT) del usuario actual: se manda a /api/presign para que el servidor
// verifique quién pide la subida. Firebase lo renueva solo cuando vence (1 hora).
export async function getCurrentIdToken(): Promise<string> {
  const user = auth.currentUser
  if (!user) throw new Error('Necesitás iniciar sesión.')
  return user.getIdToken()
}
