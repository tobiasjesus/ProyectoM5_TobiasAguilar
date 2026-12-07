import type { CategoryId } from './category'

// Contrato de dominio de un producto: es lo que ven contexts y componentes.
// Las fechas son Date (no Timestamp de Firestore): la conversión ocurre en el converter,
// así ninguna capa superior depende del SDK de Firebase.
// "nameLower" (campo auxiliar para la búsqueda por prefijo) NO está acá:
// es un detalle de la base de datos y lo calcula el service al escribir.
export interface Product {
  id: string // = doc.id generado por Firestore
  name: string
  description: string
  price: number // > 0
  categoryId: CategoryId
  stock: number // >= 0 (el carrito no permite superar este valor)
  imageUrl?: string // URL pública en S3; opcional (producto sin foto todavía)
  createdAt: Date
  updatedAt: Date
}

// Datos que carga el admin en el formulario: sin id ni fechas,
// porque esos valores los generan Firestore y serverTimestamp().
export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>

// Parámetros de consulta del catálogo. Cada cambio = catálogo nuevo (se resetea la paginación).
export interface ProductQueryParams {
  categoryId?: CategoryId
  searchPrefix?: string // ya normalizado en minúsculas, mínimo 2 caracteres
  pageSize?: number
}

// Punto de corte de la paginación. En vez de exponer el DocumentSnapshot del SDK
// (que haría que el context dependa de Firestore), guardamos los valores por los que
// se ordena: nameLower + id. El id desempata productos con el mismo nombre,
// así no se saltean ni se repiten resultados entre páginas.
export interface ProductCursor {
  nameLower: string
  id: string
}

export interface ProductPage {
  products: Product[]
  cursor: ProductCursor | null // null si la página vino vacía
  hasMore: boolean
}
