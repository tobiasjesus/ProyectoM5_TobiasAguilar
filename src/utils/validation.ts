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

// ---------- Producto (formulario del admin) ----------
// Los números se manejan como TEXTO en el formulario (lo que escribe el usuario)
// y se convierten recién al guardar.
export interface ProductFormValues {
  name: string
  description: string
  price: string
  stock: string
  categoryId: string
}

export function validateProduct(values: ProductFormValues): FieldErrors<keyof ProductFormValues> {
  const errors: FieldErrors<keyof ProductFormValues> = {}
  const name = values.name.trim()
  if (name.length < 3 || name.length > 80) errors.name = 'El nombre debe tener entre 3 y 80 caracteres.'

  const description = values.description.trim()
  if (description.length < 10 || description.length > 500) {
    errors.description = 'La descripción debe tener entre 10 y 500 caracteres.'
  }

  const price = Number(values.price)
  if (values.price.trim() === '' || !Number.isFinite(price) || price <= 0) {
    errors.price = 'Ingresá un precio mayor a 0.'
  } else if (!/^\d+(\.\d{1,2})?$/.test(values.price.trim())) {
    errors.price = 'Usá números con hasta 2 decimales (ej: 15999.90).'
  }

  const stock = Number(values.stock)
  if (values.stock.trim() === '' || !Number.isInteger(stock) || stock < 0) {
    errors.stock = 'El stock debe ser un número entero mayor o igual a 0.'
  }

  if (!values.categoryId) errors.categoryId = 'Elegí una categoría.'
  return errors
}

// ---------- Reseña ----------
export interface ReviewFormValues {
  rating: number // 0 = todavía no eligió
  comment: string
}

export function validateReview(values: ReviewFormValues): FieldErrors<keyof ReviewFormValues> {
  const errors: FieldErrors<keyof ReviewFormValues> = {}
  if (!Number.isInteger(values.rating) || values.rating < 1 || values.rating > 5) {
    errors.rating = 'Elegí una puntuación de 1 a 5 estrellas.'
  }
  const comment = values.comment.trim()
  if (comment.length < 3 || comment.length > 500) errors.comment = 'El comentario debe tener entre 3 y 500 caracteres.'
  return errors
}
