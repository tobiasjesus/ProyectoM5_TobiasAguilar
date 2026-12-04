import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getAuthErrorMessage } from '../utils/authErrors'
import { getRedirectPath } from '../utils/navigation'
import { hasErrors, validateLogin, type FieldErrors, type LoginValues } from '../utils/validation'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { Alert } from '../components/ui/Alert'
import { GoogleButton } from '../components/auth/GoogleButton'

export function LoginPage() {
  const { user, loading: authLoading, error: authError, login, loginWithGoogle } = useAuth()
  const location = useLocation()

  const [values, setValues] = useState<LoginValues>({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<keyof LoginValues>>({})
  const [formError, setFormError] = useState<string | null>(null)
  // Loading del FORMULARIO (se está enviando), distinto del loading del AuthContext
  // (Firebase verificando la sesión / cargando el rol).
  const [submitting, setSubmitting] = useState(false)

  // Redirección declarativa: recién cuando el AuthContext tiene el usuario CON su rol
  // salimos del login. Así nunca llegamos a una ruta protegida con el rol sin resolver.
  if (user) return <Navigate to={getRedirectPath(location.state)} replace />

  const busy = submitting || authLoading

  function updateField(field: keyof LoginValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const errors = validateLogin(values)
    setFieldErrors(errors)
    if (hasErrors(errors)) return

    setSubmitting(true)
    try {
      await login(values.email, values.password)
    } catch (err: unknown) {
      setFormError(getAuthErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogle() {
    setFormError(null)
    setSubmitting(true)
    try {
      await loginWithGoogle()
    } catch (err: unknown) {
      setFormError(getAuthErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">Ingresar</h1>
      <p className="mt-1 text-sm text-neutral-600">Accedé a tu cuenta para comprar y ver tus órdenes.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <FormField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => updateField('email', e.target.value)}
          error={fieldErrors.email}
          disabled={busy}
        />
        <FormField
          id="login-password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={(e) => updateField('password', e.target.value)}
          error={fieldErrors.password}
          disabled={busy}
        />

        {(formError || authError) && <Alert>{formError ?? authError}</Alert>}

        <Button type="submit" fullWidth isLoading={busy} loadingText="Ingresando…">
          Ingresar
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-neutral-500">
        <span className="h-px flex-1 bg-neutral-200" /> o <span className="h-px flex-1 bg-neutral-200" />
      </div>
      <GoogleButton onClick={handleGoogle} disabled={busy} />

      <p className="mt-6 text-center text-sm">
        ¿No tenés cuenta?{' '}
        <Link to="/signup" state={location.state} className="font-semibold text-brand-700 hover:underline">
          Crear cuenta
        </Link>
      </p>
    </section>
  )
}
