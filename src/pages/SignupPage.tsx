import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getAuthErrorMessage } from '../utils/authErrors'
import { getRedirectPath } from '../utils/navigation'
import { hasErrors, validateSignup, type FieldErrors, type SignupValues } from '../utils/validation'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { Alert } from '../components/ui/Alert'
import { GoogleButton } from '../components/auth/GoogleButton'

const INITIAL_VALUES: SignupValues = { displayName: '', email: '', password: '', confirmPassword: '' }

export function SignupPage() {
  const { user, loading: authLoading, error: authError, signup, loginWithGoogle } = useAuth()
  const location = useLocation()

  const [values, setValues] = useState<SignupValues>(INITIAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<keyof SignupValues>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={getRedirectPath(location.state)} replace />

  const busy = submitting || authLoading

  function updateField(field: keyof SignupValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const errors = validateSignup(values)
    setFieldErrors(errors)
    if (hasErrors(errors)) return

    setSubmitting(true)
    try {
      await signup(values.email, values.password, values.displayName)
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
      <h1 className="text-2xl font-bold">Crear cuenta</h1>
      <p className="mt-1 text-sm text-neutral-600">Registrate para comprar en El Vestuario Deportes.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <FormField
          id="signup-name"
          label="Nombre"
          autoComplete="name"
          value={values.displayName}
          onChange={(e) => updateField('displayName', e.target.value)}
          error={fieldErrors.displayName}
          disabled={busy}
        />
        <FormField
          id="signup-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => updateField('email', e.target.value)}
          error={fieldErrors.email}
          disabled={busy}
        />
        <FormField
          id="signup-password"
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={(e) => updateField('password', e.target.value)}
          error={fieldErrors.password}
          disabled={busy}
        />
        <FormField
          id="signup-confirm"
          label="Repetir contraseña"
          type="password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={(e) => updateField('confirmPassword', e.target.value)}
          error={fieldErrors.confirmPassword}
          disabled={busy}
        />

        {(formError || authError) && <Alert>{formError ?? authError}</Alert>}

        <Button type="submit" fullWidth isLoading={busy} loadingText="Creando cuenta…">
          Crear cuenta
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-neutral-500">
        <span className="h-px flex-1 bg-neutral-200" /> o <span className="h-px flex-1 bg-neutral-200" />
      </div>
      <GoogleButton onClick={handleGoogle} disabled={busy} />

      <p className="mt-6 text-center text-sm">
        ¿Ya tenés cuenta?{' '}
        <Link to="/login" state={location.state} className="font-semibold text-brand-700 hover:underline">
          Ingresar
        </Link>
      </p>
    </section>
  )
}
