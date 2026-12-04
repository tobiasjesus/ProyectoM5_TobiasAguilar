// Firebase Auth solo dice QUIÉN es el usuario. El rol (QUÉ puede hacer)
// vive en Firestore, en el documento users/{uid}, y lo asigna un admin a mano.
export type UserRole = 'customer' | 'admin'

// Usuario de la app, desacoplado del tipo "User" de Firebase:
// los componentes no dependen del SDK y el rol viaja junto a la identidad.
export interface AppUser {
  uid: string // = uid de Firebase Auth = id del documento en users/
  email: string
  displayName: string
  role: UserRole
}

export const USER_ROLES: readonly UserRole[] = ['customer', 'admin']

// Identidad mínima que entrega Firebase Auth (sin rol). La arma el authService
// para que el AuthContext no dependa del tipo User del SDK.
export interface AuthIdentity {
  uid: string
  email: string
  displayName: string | null
}

// API pública del AuthContext (lo que devuelve useAuth()).
export interface AuthContextValue {
  user: AppUser | null
  loading: boolean // true mientras Firebase verifica la sesión O se resuelve el rol
  error: string | null // error al cargar el perfil (no los errores de formulario)
  signup: (email: string, password: string, displayName: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
}
