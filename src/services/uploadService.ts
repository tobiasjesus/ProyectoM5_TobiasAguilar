import { getCurrentIdToken } from './authService'
import { validateImageFile } from '../utils/imageValidation'

function isPresignResponse(value: unknown): value is { uploadUrl: string; publicUrl: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).uploadUrl === 'string' &&
    typeof (value as Record<string, unknown>).publicUrl === 'string'
  )
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && typeof (body as Record<string, unknown>).error === 'string') {
      return (body as { error: string }).error
    }
  } catch {
    // respuesta sin JSON: usamos el mensaje genérico
  }
  return fallback
}

// Sube una imagen a S3 en 2 pasos y devuelve la URL pública para guardar en Firestore:
//  1) POST /api/presign (con el ID token) → URL firmada que vence en 60 s
//  2) PUT del archivo DIRECTO a S3 (el archivo no pasa por nuestro servidor)
export async function uploadProductImage(file: File): Promise<string> {
  const validationError = validateImageFile(file)
  if (validationError) throw new Error(validationError)

  const idToken = await getCurrentIdToken()
  const presign = await fetch('/api/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ contentType: file.type, size: file.size }),
  })
  if (!presign.ok) throw new Error(await readErrorMessage(presign, 'No pudimos preparar la subida de la imagen.'))

  const data: unknown = await presign.json()
  if (!isPresignResponse(data)) throw new Error('Respuesta inesperada del servidor.')

  // El Content-Type debe ser el MISMO que se firmó; si no, S3 responde 403.
  const upload = await fetch(data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file })
  if (!upload.ok) throw new Error('No pudimos subir la imagen a S3. Intentá de nuevo.')

  return data.publicUrl
}
