// Traduce errores de Firestore a mensajes comprensibles (nunca stacktraces ni códigos crudos).
function getErrorCode(error: unknown): string | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: unknown }).code
    return typeof code === 'string' ? code : null
  }
  return null
}

export function getFirestoreErrorMessage(error: unknown, fallback = 'No pudimos cargar la información.'): string {
  switch (getErrorCode(error)) {
    case 'permission-denied':
      return 'No tenés permisos para realizar esta acción.'
    case 'unavailable':
      return 'No hay conexión con el servidor. Revisá tu internet e intentá de nuevo.'
    case 'failed-precondition':
      // Caso típico: falta un índice compuesto (el link para crearlo está en la consola).
      return 'La consulta todavía no está disponible. Intentá de nuevo en unos minutos.'
    case 'not-found':
      return 'No encontramos lo que buscabas.'
    default:
      return fallback
  }
}
