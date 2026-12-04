// Categorías fijas de la tienda (no hay colección "categories" en Firestore).
// El array "as const" es la única fuente de verdad: el tipo CategoryId se DERIVA de él,
// así que agregar una categoría acá la habilita en el tipo, los filtros y los formularios.
export const CATEGORY_IDS = [
  'remeras',
  'buzos-camperas',
  'pantalones-shorts',
  'calzado',
  'accesorios',
] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]

// Record<CategoryId, string> obliga a tener una etiqueta para CADA categoría:
// si falta una, TypeScript marca error.
export const CATEGORY_LABELS: Record<CategoryId, string> = {
  remeras: 'Remeras',
  'buzos-camperas': 'Buzos y camperas',
  'pantalones-shorts': 'Pantalones y shorts',
  calzado: 'Calzado',
  accesorios: 'Accesorios',
}

// Type guard: valida datos externos (Firestore, URL, formularios) sin usar "any".
export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && (CATEGORY_IDS as readonly string[]).includes(value)
}
