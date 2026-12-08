import { useCallback, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { createReview, deleteReview, getReviewsContext, updateReview } from '../../services/reviewService'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import { formatDate } from '../../utils/format'
import type { Rating, Review } from '../../types/review'
import { StarRating } from './StarRating'
import { ReviewForm } from './ReviewForm'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Alert'

function ReviewItem({ review, canDelete, onDelete }: { review: Review; canDelete: boolean; onDelete: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  return (
    <li className="flex flex-col gap-1 border-b border-neutral-200 py-3 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StarRating value={review.rating} size="sm" />
          <span className="font-semibold">{review.userName}</span>
        </div>
        <span className="text-xs text-neutral-500">{formatDate(review.createdAt)}</span>
      </div>
      <p className="whitespace-pre-line text-neutral-800">{review.comment}</p>
      {canDelete &&
        (confirming ? (
          <div className="flex items-center gap-2 self-end">
            <span className="text-xs text-red-700">¿Eliminar la reseña?</span>
            <Button
              variant="danger"
              size="sm"
              isLoading={deleting}
              loadingText="…"
              onClick={async () => {
                setDeleting(true)
                try {
                  await onDelete()
                } finally {
                  setDeleting(false)
                  setConfirming(false)
                }
              }}
            >
              Sí, eliminar
            </Button>
            <Button variant="ghost" size="sm" disabled={deleting} onClick={() => setConfirming(false)}>
              No
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" className="self-end text-red-700" onClick={() => setConfirming(true)}>
            Eliminar
          </Button>
        ))}
    </li>
  )
}

// Sección de reseñas del detalle de producto (container).
// Una sola carga trae: últimas reseñas, promedio/cantidad, mi reseña y si compré el producto.
export function ProductReviews({ productId }: { productId: string }) {
  const { user } = useAuth()
  const location = useLocation()
  const [editing, setEditing] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  // Si cambia el producto o el usuario (login/logout), se vuelve a cargar.
  const load = useCallback(() => getReviewsContext(productId, user), [productId, user])
  const { state, retry } = useAsync(load)
  // Después de crear/editar/borrar: retry() vuelve a ejecutar la misma carga (datos frescos).
  const reload = () => {
    setEditing(false)
    retry()
  }

  async function handleCreate(input: { rating: Rating; comment: string }, orderId: string) {
    if (!user) return
    await createReview(productId, user, orderId, input)
    reload()
  }
  async function handleUpdate(input: { rating: Rating; comment: string }) {
    if (!user) return
    await updateReview(productId, user.uid, input)
    reload()
  }
  async function handleDelete(reviewerUid: string) {
    setActionError(null)
    try {
      await deleteReview(productId, reviewerUid)
      reload()
    } catch (err: unknown) {
      console.error('[ProductReviews] Error al eliminar', err)
      setActionError(getFirestoreErrorMessage(err, 'No se pudo eliminar la reseña.'))
    }
  }

  function renderMyArea() {
    if (state.status !== 'success') return null
    const { myReview, purchaseOrderId } = state.data
    if (!user) {
      return (
        <p className="text-sm text-neutral-700">
          <Link to="/login" state={{ from: location.pathname }} className="font-semibold text-brand-700 underline">
            Iniciá sesión
          </Link>{' '}
          para dejar tu reseña.
        </p>
      )
    }
    if (myReview) {
      return editing ? (
        <ReviewForm initialReview={myReview} onSubmit={handleUpdate} onCancel={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-neutral-700">Ya dejaste tu reseña.</span>
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            Editar mi reseña
          </Button>
        </div>
      )
    }
    if (!purchaseOrderId) {
      return <p className="text-sm text-neutral-600">Solo quienes compraron este producto pueden dejar una reseña.</p>
    }
    return <ReviewForm onSubmit={(input) => handleCreate(input, purchaseOrderId)} />
  }

  return (
    <section aria-labelledby="reviews-title" className="flex flex-col gap-4 border-t border-neutral-200 pt-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="reviews-title" className="text-xl font-bold">
          Reseñas
        </h2>
        {state.status === 'success' &&
          (state.data.summary.average !== null ? (
            <span className="flex items-center gap-2">
              <StarRating value={state.data.summary.average} />
              <span className="font-semibold">
                {state.data.summary.average.toLocaleString('es-AR', { maximumFractionDigits: 1 })}
              </span>
              <span className="text-sm text-neutral-600">
                ({state.data.summary.count} {state.data.summary.count === 1 ? 'reseña' : 'reseñas'})
              </span>
            </span>
          ) : (
            <span className="text-sm text-neutral-600">Sin reseñas todavía</span>
          ))}
      </div>

      {state.status === 'loading' && <p className="text-sm text-neutral-600" role="status">Cargando reseñas…</p>}
      {state.status === 'error' && (
        <Alert>
          {getFirestoreErrorMessage(state.error, 'No pudimos cargar las reseñas.')}{' '}
          <button type="button" onClick={retry} className="font-semibold underline">
            Reintentar
          </button>
        </Alert>
      )}
      {actionError && <Alert>{actionError}</Alert>}

      {renderMyArea()}

      {state.status === 'success' && state.data.reviews.length > 0 && (
        <ul className="rounded-xl border border-neutral-200 bg-white px-4">
          {state.data.reviews.map((review) => (
            <ReviewItem
              key={review.id}
              review={review}
              canDelete={Boolean(user && (user.uid === review.userId || user.role === 'admin'))}
              onDelete={() => handleDelete(review.userId)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
