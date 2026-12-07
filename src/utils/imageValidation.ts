// Mismas reglas que valida /api/presign (el servidor valida de nuevo: esto es solo UX).
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB

export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) return 'Formato no permitido. Usá JPG, PNG o WEBP.'
  if (file.size > MAX_IMAGE_BYTES) return 'La imagen supera los 5 MB.'
  return null
}
