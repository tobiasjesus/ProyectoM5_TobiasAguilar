// Firebase devuelve códigos técnicos (auth/...). Acá los traducimos a mensajes claros.
// El error llega como "unknown" (nunca "any"): primero verificamos su forma.

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
  'auth/wrong-password': 'Email o contraseña incorrectos.',
  'auth/user-not-found': 'Email o contraseña incorrectos.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/invalid-email': 'El formato del email no es válido.',
  'auth/missing-password': 'Ingresá tu contraseña.',
  'auth/user-disabled': 'Esta cuenta fue deshabilitada.',
  'auth/too-many-requests': 'Demasiados intentos fallidos. Probá de nuevo en unos minutos.',
  'auth/network-request-failed': 'Error de conexión. Revisá tu internet e intentá de nuevo.',
  'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de terminar el ingreso.',
  'auth/cancelled-popup-request': 'Cerraste la ventana de Google antes de terminar el ingreso.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Habilitá las ventanas emergentes.',
  'auth/account-exists-with-different-credential':
    'Ya existe una cuenta con ese email usando otro método de ingreso.',
  'auth/unauthorized-domain': 'Este dominio no está autorizado para ingresar con Google.',
}

const DEFAULT_MESSAGE = 'Ocurrió un error inesperado. Intentá de nuevo.'

// Type guard: ¿el valor es un objeto con una propiedad "code" de tipo string?
function hasErrorCode(error: unknown): error is { code: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
  )
}

export function getAuthErrorMessage(error: unknown): string {
  if (!hasErrorCode(error)) return DEFAULT_MESSAGE
  return AUTH_ERROR_MESSAGES[error.code] ?? DEFAULT_MESSAGE
}
