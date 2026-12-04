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
