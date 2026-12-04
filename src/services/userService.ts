import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { USER_ROLES, type AppUser, type AuthIdentity, type UserRole } from '../types/auth'

// Perfiles de usuario en Firestore: users/{uid}.
// El id del documento es el uid de Auth, así se lee en una sola operación directa
// (doc(db, 'users', uid)) sin necesidad de una query con where.

function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value)
}

// Devuelve null si el documento NO existe (caso esperado: usuario recién registrado).
// Si existe pero está dañado (sin rol válido), lanza error: no inventamos permisos.
export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const snapshot = await getDoc(doc(db, 'users', uid))
  if (!snapshot.exists()) return null

  const data = snapshot.data()
  if (!isUserRole(data.role) || typeof data.email !== 'string') {
    throw new Error(`[userService] Perfil inválido para el usuario ${uid}`)
  }
  return {
    uid,
    email: data.email,
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    role: data.role,
  }
}

// Crea el perfil SIEMPRE como 'customer' (menor privilegio).
// Las reglas de Firestore rechazan cualquier intento de crearlo con otro rol;
// el rol admin se asigna a mano desde Firebase Console.
export async function createCustomerProfile(identity: AuthIdentity, displayName: string): Promise<AppUser> {
  const profile: AppUser = {
    uid: identity.uid,
    email: identity.email,
    displayName,
    role: 'customer',
  }
  await setDoc(doc(db, 'users', identity.uid), {
    ...profile,
    createdAt: serverTimestamp(), // hora del servidor, nunca new Date() del cliente
  })
  return profile
}
