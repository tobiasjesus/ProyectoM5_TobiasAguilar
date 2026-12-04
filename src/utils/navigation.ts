// Lee la ruta a la que el usuario quería ir antes de que lo mandaran al login
// (ProtectedRoute la guarda en location.state.from). location.state es "unknown":
// se valida su forma en lugar de castear.
export function getRedirectPath(state: unknown, fallback = '/'): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof (state as { from: unknown }).from === 'string'
  ) {
    const from = (state as { from: string }).from
    // Evita volver a /login o /signup después de ingresar.
    if (from !== '/login' && from !== '/signup') return from
  }
  return fallback
}
