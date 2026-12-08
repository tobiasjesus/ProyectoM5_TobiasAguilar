import { useState, type FormEvent } from 'react'
import { hasErrors, validateReview, type ReviewFormValues } from '../../utils/validation'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import { isRating, type Rating, type Review } from '../../types/review'
import { StarInput } from './StarInput'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Alert'

interface ReviewFormProps {
  initialReview?: Review | null // si viene, es edición
  onSubmit: (input: { rating: Rating; comment: string }) => Promise<void>
  onCancel?: () => void
}

export function ReviewForm({ initialReview, onSubmit, onCancel }: ReviewFormProps) {
  const [values, setValues] = useState<ReviewFormValues>({
    rating: initialReview?.rating ?? 0,
    comment: initialReview?.comment ?? '',
  })
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const errors = validateReview(values)
  const show = (field: keyof ReviewFormValues) => (submitAttempted ? errors[field] : undefined)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitAttempted(true)
    if (hasErrors(errors) || !isRating(values.rating) || isSubmitting) return
    setIsSubmitting(true)
    setError(null)
    try {
      await onSubmit({ rating: values.rating, comment: values.comment.trim() })
    } catch (err: unknown) {
      console.error('[ReviewForm] Error al guardar la reseña', err)
      setError(getFirestoreErrorMessage(err, 'No pudimos guardar tu reseña. Intentá de nuevo.'))
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4">
      {error && <Alert>{error}</Alert>}
      <StarInput
        value={values.rating}
        onChange={(rating) => setValues((v) => ({ ...v, rating }))}
        error={show('rating')}
        disabled={isSubmitting}
      />
      <div className="flex flex-col gap-1">
        <label htmlFor="review-comment" className="text-sm font-medium">
          Tu comentario
        </label>
        <textarea
          id="review-comment"
          rows={3}
          maxLength={500}
          value={values.comment}
          onChange={(e) => setValues((v) => ({ ...v, comment: e.target.value }))}
          aria-invalid={Boolean(show('comment'))}
          aria-describedby={show('comment') ? 'review-comment-error' : undefined}
          disabled={isSubmitting}
          className={`rounded-md border px-3 py-2 outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-500/40 ${
            show('comment') ? 'border-red-700' : 'border-neutral-300'
          }`}
        />
        {show('comment') && (
          <p id="review-comment-error" className="text-sm text-red-700">
            {show('comment')}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
        )}
        <Button type="submit" size="sm" isLoading={isSubmitting} loadingText="Guardando…">
          {initialReview ? 'Guardar cambios' : 'Publicar reseña'}
        </Button>
      </div>
    </form>
  )
}
