// Vercel Serverless Function: POST /api/presign
// Genera una URL FIRMADA (presigned) para que el navegador del admin suba UNA imagen
// directo a S3. Las credenciales de AWS viven solo acá (process.env, sin prefijo VITE_)
// y nunca llegan al navegador.
//
// Flujo: 1) el front manda { contentType, size } + su ID token de Firebase
//        2) acá verificamos el token y que el usuario sea admin
//        3) devolvemos { uploadUrl, publicUrl } con vencimiento de 60 s
//        4) el front hace PUT del archivo a uploadUrl y guarda publicUrl en Firestore
import { randomUUID } from 'node:crypto'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import type { VercelRequest, VercelResponse } from '@vercel/node'

export const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const
export type AllowedContentType = keyof typeof ALLOWED_TYPES
export const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const URL_TTL_SECONDS = 60

// ---------- Validación del cuerpo (pura, testeable) ----------
export type PresignBody = { contentType: AllowedContentType; size: number }

export function parsePresignBody(body: unknown): PresignBody | { error: string } {
  if (typeof body !== 'object' || body === null) return { error: 'Cuerpo inválido.' }
  const { contentType, size } = body as Record<string, unknown>
  if (typeof contentType !== 'string' || !(contentType in ALLOWED_TYPES)) {
    return { error: 'Formato no permitido. Usá JPG, PNG o WEBP.' }
  }
  if (typeof size !== 'number' || !Number.isInteger(size) || size <= 0) return { error: 'Tamaño inválido.' }
  if (size > MAX_SIZE_BYTES) return { error: 'La imagen supera los 5 MB.' }
  return { contentType: contentType as AllowedContentType, size }
}

// El nombre lo genera el SERVIDOR (no se usa el nombre que manda el usuario):
// evita colisiones y nombres maliciosos (../, espacios, caracteres raros).
export function buildObjectKey(contentType: AllowedContentType, id: string = randomUUID()): string {
  return `products/${id}.${ALLOWED_TYPES[contentType]}`
}

// ---------- Autenticación: ¿quién pide la URL? ----------
// Verificamos el ID token de Firebase con las claves PÚBLICAS de Google (no hace falta
// ningún secreto extra). Después leemos users/{uid} con el MISMO token: las reglas de
// Firestore permiten que cada usuario lea su perfil, así confirmamos el rol 'admin'.
const GOOGLE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)

async function getAdminUid(idToken: string, projectId: string): Promise<string | null> {
  const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  })
  const uid = payload.sub
  if (!uid) return null

  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`,
    { headers: { Authorization: `Bearer ${idToken}` } },
  )
  if (!response.ok) return null
  const profile = (await response.json()) as { fields?: { role?: { stringValue?: string } } }
  return profile.fields?.role?.stringValue === 'admin' ? uid : null
}

function readEnv() {
  const env = {
    region: process.env.AWS_REGION,
    bucket: process.env.S3_BUCKET,
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    projectId: process.env.FIREBASE_PROJECT_ID ?? process.env.VITE_FIREBASE_PROJECT_ID,
  }
  const missing = Object.entries(env)
    .filter(([, value]) => !value)
    .map(([key]) => key)
  return { env, missing }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido.' })
  }

  const { env, missing } = readEnv()
  if (missing.length > 0) {
    // Se loguea QUÉ falta (nunca los valores) para diagnosticar en los logs de Vercel.
    console.error('[presign] Faltan variables de entorno:', missing.join(', '))
    return res.status(500).json({ error: 'El servidor no está configurado para subir imágenes.' })
  }

  const authHeader = req.headers.authorization ?? ''
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
  if (!idToken) return res.status(401).json({ error: 'Falta iniciar sesión.' })

  try {
    const uid = await getAdminUid(idToken, env.projectId as string)
    if (!uid) return res.status(403).json({ error: 'Solo un administrador puede subir imágenes.' })
  } catch {
    return res.status(401).json({ error: 'Sesión inválida o vencida. Volvé a iniciar sesión.' })
  }

  const parsed = parsePresignBody(req.body)
  if ('error' in parsed) return res.status(400).json({ error: parsed.error })

  try {
    const s3 = new S3Client({
      region: env.region,
      credentials: { accessKeyId: env.accessKeyId as string, secretAccessKey: env.secretAccessKey as string },
    })
    const key = buildObjectKey(parsed.contentType)
    // ContentType queda FIRMADO: S3 rechaza el PUT si el archivo declara otro tipo.
    const command = new PutObjectCommand({ Bucket: env.bucket, Key: key, ContentType: parsed.contentType })
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: URL_TTL_SECONDS })
    const publicUrl = `https://${env.bucket}.s3.${env.region}.amazonaws.com/${key}`
    return res.status(200).json({ uploadUrl, publicUrl })
  } catch (err) {
    console.error('[presign] Error al firmar la URL', err instanceof Error ? err.message : err)
    return res.status(500).json({ error: 'No pudimos preparar la subida. Intentá de nuevo.' })
  }
}
