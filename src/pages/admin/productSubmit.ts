import { uploadProductImage } from '../../services/uploadService'
import type { ProductInput } from '../../types/product'
import type { ProductFormSubmit } from '../../components/admin/ProductForm'

// Paso común de crear y editar: si hay imagen nueva, primero se sube a S3 y
// recién con la URL pública se arma el ProductInput que va a Firestore.
export async function resolveProductInput({ input, imageFile, currentImageUrl }: ProductFormSubmit): Promise<ProductInput> {
  const imageUrl = imageFile ? await uploadProductImage(imageFile) : currentImageUrl
  return { ...input, ...(imageUrl ? { imageUrl } : {}) }
}
