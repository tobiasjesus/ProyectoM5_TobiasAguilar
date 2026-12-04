// Validaciones de formularios (lado cliente). Mejoran la experiencia, pero NO son seguridad:
// Firebase Auth y las reglas de Firestore validan de nuevo del lado del servidor.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type FieldErrors<TField extends string> = Partial<Record<TField, string>>

export interface SignupValues {
  displayName: string
  email: string
  password: string
  confirmPassword: string
}

export interface LoginValues {
  email: string
  password: string
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues> {
  const errors: FieldErrors<keyof LoginValues> = {}
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Ingresá un email válido.'
  if (!values.password) errors.password = 'Ingresá tu contraseña.'
  return errors
}

export function validateSignup(values: SignupValues): FieldErrors<keyof SignupValues> {
  const errors: FieldErrors<keyof SignupValues> = {}
  if (values.displayName.trim().length < 2) {
    errors.displayName = 'Ingresá tu nombre (mínimo 2 caracteres).'
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Ingresá un email válido.'
  if (values.password.length < 6) {
    errors.password = 'La contraseña debe tener al menos 6 caracteres.'
  }
  // Firebase no conoce "confirmar contraseña": esta validación es solo del formulario.
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Las contraseñas no coinciden.'
  }
  return errors
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean)
}
