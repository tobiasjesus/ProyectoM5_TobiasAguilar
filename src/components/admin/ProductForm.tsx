import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CATEGORY_IDS, CATEGORY_LABELS, isCategoryId } from '../../types/category'
import type { Product, ProductInput } from '../../types/product'
import { hasErrors, validateProduct, type ProductFormValues } from '../../utils/validation'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import { ACCEPTED_IMAGE_TYPES, validateImageFile } from '../../utils/imageValidation'
import { FormField } from '../ui/FormField'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Alert'

export interface ProductFormSubmit {
  input: Omit<ProductInput, 'imageUrl'>
  imageFile: File | null // imagen NUEVA elegida (hay que subirla)
  currentImageUrl: string | undefined // imagen que se conserva (undefined = sin imagen)
}

interface ProductFormProps {
  initialProduct?: Product // si viene, es edición
  submitLabel: string
  onSubmit: (data: ProductFormSubmit) => Promise<void>
}

type FieldName = keyof ProductFormValues

const inputClass = (hasError: boolean) =>
  [
    'rounded-md border px-3 py-2 text-base outline-none transition-colors',
    'focus:border-brand-700 focus:ring-2 focus:ring-brand-500/40 disabled:bg-neutral-100',
    hasError ? 'border-red-700' : 'border-neutral-300',
  ].join(' ')

function toMessage(err: unknown): string {
  const firestoreMessage = getFirestoreErrorMessage(err, '')
  if (firestoreMessage) return firestoreMessage
  if (err instanceof Error && err.message) return err.message
  return 'No pudimos guardar el producto. Intentá de nuevo.'
}

// Formulario reutilizable para crear y editar. Valida al salir de cada campo (onBlur)
// y al enviar. No sabe de Firestore ni de S3: entrega los datos a la página (container).
export function ProductForm({ initialProduct, submitLabel, onSubmit }: ProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>({
    name: initialProduct?.name ?? '',
    description: initialProduct?.description ?? '',
    price: initialProduct ? String(initialProduct.price) : '',
    stock: initialProduct ? String(initialProduct.stock) : '',
    categoryId: initialProduct?.categoryId ?? '',
  })
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [currentImageUrl, setCurrentImageUrl] = useState(initialProduct?.imageUrl)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const errors = validateProduct(values)
  const showError = (field: FieldName) => (touched[field] || submitAttempted ? errors[field] : undefined)

  // Vista previa local de la imagen elegida (todavía no subida). Se libera la memoria al cambiarla.
  const previewUrl = useMemo(() => (imageFile ? URL.createObjectURL(imageFile) : null), [imageFile])
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function update(field: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }))
  }
  function markTouched(field: FieldName) {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  function handleFileChange(file: File | undefined) {
    if (!file) return
    const error = validateImageFile(file)
    setImageError(error)
    setImageFile(error ? null : file)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitAttempted(true)
    if (hasErrors(errors) || imageError || isSubmitting || !isCategoryId(values.categoryId)) return

    setIsSubmitting(true)
    setSubmitError(null)
    try {
      await onSubmit({
        input: {
          name: values.name.trim(),
          description: values.description.trim(),
          price: Number(values.price),
          stock: Number(values.stock),
          categoryId: values.categoryId,
        },
        imageFile,
        currentImageUrl,
      })
    } catch (err: unknown) {
      console.error('[ProductForm] Error al guardar', err)
      setSubmitError(toMessage(err))
      setIsSubmitting(false)
    }
    // En éxito la página navega a otra ruta, así que no hace falta resetear el estado.
  }

  const shownImage = previewUrl ?? currentImageUrl

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {submitError && <Alert>{submitError}</Alert>}

      <FormField
        id="product-name"
        label="Nombre"
        value={values.name}
        onChange={(e) => update('name', e.target.value)}
        onBlur={() => markTouched('name')}
        error={showError('name')}
        maxLength={80}
        disabled={isSubmitting}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor="product-description" className="text-sm font-medium">
          Descripción
        </label>
        <textarea
          id="product-description"
          rows={4}
          value={values.description}
          onChange={(e) => update('description', e.target.value)}
          onBlur={() => markTouched('description')}
          aria-invalid={Boolean(showError('description'))}
          aria-describedby={showError('description') ? 'product-description-error' : undefined}
          maxLength={500}
          disabled={isSubmitting}
          className={inputClass(Boolean(showError('description')))}
        />
        {showError('description') && (
          <p id="product-description-error" className="text-sm text-red-700">
            {showError('description')}
          </p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <FormField
          id="product-price"
          label="Precio (ARS)"
          inputMode="decimal"
          value={values.price}
          onChange={(e) => update('price', e.target.value)}
          onBlur={() => markTouched('price')}
          error={showError('price')}
          disabled={isSubmitting}
        />
        <FormField
          id="product-stock"
          label="Stock"
          inputMode="numeric"
          value={values.stock}
          onChange={(e) => update('stock', e.target.value)}
          onBlur={() => markTouched('stock')}
          error={showError('stock')}
          disabled={isSubmitting}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="product-category" className="text-sm font-medium">
            Categoría
          </label>
          <select
            id="product-category"
            value={values.categoryId}
            onChange={(e) => update('categoryId', e.target.value)}
            onBlur={() => markTouched('categoryId')}
            aria-invalid={Boolean(showError('categoryId'))}
            aria-describedby={showError('categoryId') ? 'product-category-error' : undefined}
            disabled={isSubmitting}
            className={`${inputClass(Boolean(showError('categoryId')))} bg-white`}
          >
            <option value="">Elegí una…</option>
            {CATEGORY_IDS.map((id) => (
              <option key={id} value={id}>
                {CATEGORY_LABELS[id]}
              </option>
            ))}
          </select>
          {showError('categoryId') && (
            <p id="product-category-error" className="text-sm text-red-700">
              {showError('categoryId')}
            </p>
          )}
        </div>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-md border border-neutral-300 p-4">
        <legend className="px-1 text-sm font-medium">Imagen (opcional)</legend>
        {shownImage ? (
          <img src={shownImage} alt="Vista previa del producto" className="aspect-square w-40 rounded-md object-cover" />
        ) : (
          <p className="text-sm text-neutral-600">Sin imagen: se mostrará el logo de la tienda.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="product-image"
            className="cursor-pointer rounded-md border border-ink px-3 py-1.5 text-sm font-semibold hover:bg-neutral-100 focus-within:outline-2 focus-within:outline-brand-700"
          >
            {shownImage ? 'Cambiar imagen' : 'Elegir imagen'}
            <input
              id="product-image"
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(',')}
              className="sr-only"
              disabled={isSubmitting}
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>
          {shownImage && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                setImageFile(null)
                setCurrentImageUrl(undefined)
              }}
            >
              Quitar imagen
            </Button>
          )}
        </div>
        <p className="text-xs text-neutral-600">JPG, PNG o WEBP, hasta 5 MB. Se sube a AWS S3 al guardar.</p>
        {imageError && (
          <p role="alert" className="text-sm text-red-700">
            {imageError}
          </p>
        )}
      </fieldset>

      <div className="flex justify-end">
        <Button type="submit" isLoading={isSubmitting} loadingText={imageFile ? 'Subiendo imagen y guardando…' : 'Guardando…'}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
