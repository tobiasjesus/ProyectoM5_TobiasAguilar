import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  serverTimestamp,
  updateDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore'
import { db } from './firebase'
import { productConverter } from './converters/productConverter'
import type { Product, ProductCursor, ProductInput, ProductPage, ProductQueryParams } from '../types/product'

export const DEFAULT_PAGE_SIZE = 12

// Referencia tipada: todo lo que se lee por acá ya es Product (no datos crudos).
const productsRef = collection(db, 'products').withConverter(productConverter)

// Construye la consulta del catálogo combinando filtro, búsqueda y paginación.
// Firestore no tiene búsqueda "contains": se busca por PREFIJO sobre nameLower.
// Se usan where >= / <= (y no startAt/endAt) porque startAt y startAfter son dos
// cursores de inicio y no se pueden combinar con la paginación.
// Índice compuesto necesario: products (categoryId ASC, nameLower ASC) — ver firestore.indexes.json.
export async function getProductsPage(
  params: ProductQueryParams,
  cursor: ProductCursor | null = null,
): Promise<ProductPage> {
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE
  const constraints: QueryConstraint[] = []

  if (params.categoryId) constraints.push(where('categoryId', '==', params.categoryId))
  if (params.searchPrefix) {
    constraints.push(where('nameLower', '>=', params.searchPrefix))
    constraints.push(where('nameLower', '<=', params.searchPrefix + ''))
  }
  // Orden estable: nombre y, ante empate, id del documento.
  constraints.push(orderBy('nameLower'), orderBy(documentId()))
  if (cursor) constraints.push(startAfter(cursor.nameLower, cursor.id))
  constraints.push(limit(pageSize))

  const snapshot = await getDocs(query(productsRef, ...constraints))
  const products = snapshot.docs.map((d) => d.data())
  const last = products.at(-1)

  return {
    products,
    cursor: last ? { nameLower: last.name.toLowerCase(), id: last.id } : null,
    // Si llegó una página completa, puede haber más.
    hasMore: products.length === pageSize,
  }
}

// null si no existe (caso esperado: link viejo o producto borrado).
export async function getProductById(id: string): Promise<Product | null> {
  const snapshot = await getDoc(doc(productsRef, id))
  return snapshot.exists() ? snapshot.data() : null
}

// Versión ACTUAL de varios productos (checkout: revalidar precio y stock del carrito).
// Devuelve null para los que ya no existen.
export async function getProductsByIds(ids: string[]): Promise<Map<string, Product | null>> {
  const unique = [...new Set(ids)]
  const products = await Promise.all(unique.map((id) => getProductById(id)))
  return new Map(unique.map((id, i) => [id, products[i]]))
}

// ---------- Escritura (solo admin: lo exigen las reglas de Firestore) ----------
// Se escribe sin converter porque las fechas son serverTimestamp() (las pone el servidor).
const productsCollection = collection(db, 'products')

function toWritableFields(input: ProductInput) {
  return {
    name: input.name.trim(),
    nameLower: input.name.trim().toLowerCase(), // campo auxiliar para la búsqueda por prefijo
    description: input.description.trim(),
    price: input.price,
    categoryId: input.categoryId,
    stock: input.stock,
  }
}

export async function createProduct(input: ProductInput): Promise<string> {
  const ref = await addDoc(productsCollection, {
    ...toWritableFields(input),
    ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

// createdAt NO se toca (las reglas verifican que no cambie). Sin imagen → se borra el campo.
export async function updateProduct(id: string, input: ProductInput): Promise<void> {
  await updateDoc(doc(productsCollection, id), {
    ...toWritableFields(input),
    imageUrl: input.imageUrl ? input.imageUrl : deleteField(),
    updatedAt: serverTimestamp(),
  })
}

// Las órdenes guardan su propia "foto" del producto: borrarlo no rompe el historial.
export async function deleteProduct(id: string): Promise<void> {
  await deleteDoc(doc(productsCollection, id))
}
