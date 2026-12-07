import {
  Timestamp,
  type DocumentData,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { isCategoryId } from '../../types/category'
import type { Product } from '../../types/product'

// Borde entre Firestore y el dominio: acá (y solo acá) se convierte Timestamp -> Date
// y se valida que el documento cumpla el contrato. Si falta un campo invariante,
// se LANZA un error: no inventamos valores por defecto.
export const productConverter: FirestoreDataConverter<Product> = {
  toFirestore(product: Product): DocumentData {
    return {
      name: product.name,
      nameLower: product.name.toLowerCase(),
      description: product.description,
      price: product.price,
      categoryId: product.categoryId,
      stock: product.stock,
      ...(product.imageUrl ? { imageUrl: product.imageUrl } : {}),
      createdAt: Timestamp.fromDate(product.createdAt),
      updatedAt: Timestamp.fromDate(product.updatedAt),
    }
  },

  fromFirestore(snapshot: QueryDocumentSnapshot): Product {
    const data = snapshot.data()
    const valid =
      typeof data.name === 'string' &&
      typeof data.description === 'string' &&
      typeof data.price === 'number' &&
      Number.isFinite(data.price) &&
      typeof data.stock === 'number' &&
      isCategoryId(data.categoryId) &&
      data.createdAt instanceof Timestamp &&
      data.updatedAt instanceof Timestamp

    if (!valid) {
      throw new Error(`[productConverter] Documento inválido o incompleto: products/${snapshot.id}`)
    }

    return {
      id: snapshot.id,
      name: data.name,
      description: data.description,
      price: data.price,
      categoryId: data.categoryId,
      stock: data.stock,
      imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    }
  },
}
