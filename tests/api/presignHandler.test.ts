// @vitest-environment node
// Test del HANDLER completo de /api/presign con AWS SDK, jose y fetch simulados:
// cero dependencia de AWS, Google o Firestore reales.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VercelRequest, VercelResponse } from '@vercel/node'

vi.mock('jose', () => ({ createRemoteJWKSet: vi.fn(() => 'jwks'), jwtVerify: vi.fn() }))
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: vi.fn(),
  PutObjectCommand: vi.fn(function (this: { input: unknown }, input: unknown) {
    this.input = input
  }),
}))
vi.mock('@aws-sdk/s3-request-presigner', () => ({ getSignedUrl: vi.fn() }))

import { jwtVerify } from 'jose'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import handler from '../../api/presign'

const ENV = {
  AWS_REGION: 'us-east-2',
  S3_BUCKET: 'bucket-test',
  AWS_ACCESS_KEY_ID: 'test-key-id',
  AWS_SECRET_ACCESS_KEY: 'test-secret',
  FIREBASE_PROJECT_ID: 'proyecto-test',
}

function mockRes() {
  const res = { statusCode: 0, body: undefined as unknown, headers: {} as Record<string, string> }
  const api = {
    status(code: number) {
      res.statusCode = code
      return api
    },
    json(body: unknown) {
      res.body = body
      return api
    },
    setHeader(name: string, value: string) {
      res.headers[name] = value
      return api
    },
  }
  return { res, api: api as unknown as VercelResponse }
}

function request(overrides: Partial<VercelRequest> = {}): VercelRequest {
  return {
    method: 'POST',
    headers: { authorization: 'Bearer token-valido' },
    body: { contentType: 'image/png', size: 1000 },
    ...overrides,
  } as VercelRequest
}

function mockFirestoreRole(role: string | null, ok = true) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok, json: async () => (role ? { fields: { role: { stringValue: role } } } : {}) })),
  )
}

async function call(req: VercelRequest) {
  const { res, api } = mockRes()
  await handler(req, api)
  return res
}

describe('handler /api/presign', () => {
  beforeEach(() => {
    for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v)
    vi.mocked(jwtVerify).mockResolvedValue({ payload: { sub: 'uid-admin' } } as never)
    vi.mocked(getSignedUrl).mockResolvedValue('https://s3.test/upload?firma=abc')
    mockFirestoreRole('admin')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('405 si el método no es POST', async () => {
    const res = await call(request({ method: 'GET' }))
    expect(res.statusCode).toBe(405)
    expect(res.headers.Allow).toBe('POST')
  })

  it('500 si falta configuración (sin exponer valores)', async () => {
    vi.stubEnv('S3_BUCKET', '')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await call(request())
    expect(res.statusCode).toBe(500)
    expect(JSON.stringify(res.body)).not.toContain('test-secret')
  })

  it('401 sin token', async () => {
    const res = await call(request({ headers: {} }))
    expect(res.statusCode).toBe(401)
  })

  it('401 si el token es inválido o venció', async () => {
    vi.mocked(jwtVerify).mockRejectedValue(new Error('JWTExpired'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const res = await call(request())
    expect(res.statusCode).toBe(401)
  })

  it('403 si el usuario no es admin, y NO firma nada', async () => {
    mockFirestoreRole('customer')
    const res = await call(request())
    expect(res.statusCode).toBe(403)
    expect(getSignedUrl).not.toHaveBeenCalled()
  })

  it('400 si el archivo no es una imagen permitida', async () => {
    const res = await call(request({ body: { contentType: 'application/x-msdownload', size: 10 } }))
    expect(res.statusCode).toBe(400)
    expect(getSignedUrl).not.toHaveBeenCalled()
  })

  it('200 para un admin: firma un PUT de 60 s con key generada en el servidor', async () => {
    const res = await call(request())
    expect(res.statusCode).toBe(200)

    const input = vi.mocked(PutObjectCommand).mock.calls[0][0] as { Bucket: string; Key: string; ContentType: string }
    expect(input.Bucket).toBe('bucket-test')
    expect(input.ContentType).toBe('image/png')
    expect(input.Key).toMatch(/^products\/[0-9a-f-]{36}\.png$/)
    expect(vi.mocked(getSignedUrl).mock.calls[0][2]).toEqual({ expiresIn: 60 })

    expect(res.body).toEqual({
      uploadUrl: 'https://s3.test/upload?firma=abc',
      publicUrl: `https://bucket-test.s3.us-east-2.amazonaws.com/${input.Key}`,
    })
  })
})
