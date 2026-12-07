// @vitest-environment node
// Tests de la lógica PURA de la función serverless (sin AWS ni red).
// Está fuera de api/ porque Vercel convertiría cualquier archivo de api/ en un endpoint.
import { describe, expect, it } from 'vitest'
import { buildObjectKey, MAX_SIZE_BYTES, parsePresignBody } from '../../api/presign'

describe('parsePresignBody', () => {
  it('acepta JPG, PNG y WEBP dentro del tamaño máximo', () => {
    expect(parsePresignBody({ contentType: 'image/png', size: 1000 })).toEqual({ contentType: 'image/png', size: 1000 })
    expect(parsePresignBody({ contentType: 'image/webp', size: MAX_SIZE_BYTES })).not.toHaveProperty('error')
  })

  it('rechaza tipos no permitidos (ej: un ejecutable o un SVG con scripts)', () => {
    expect(parsePresignBody({ contentType: 'application/x-msdownload', size: 10 })).toHaveProperty('error')
    expect(parsePresignBody({ contentType: 'image/svg+xml', size: 10 })).toHaveProperty('error')
  })

  it('rechaza tamaños inválidos o mayores a 5 MB', () => {
    expect(parsePresignBody({ contentType: 'image/png', size: 0 })).toHaveProperty('error')
    expect(parsePresignBody({ contentType: 'image/png', size: 1.5 })).toHaveProperty('error')
    expect(parsePresignBody({ contentType: 'image/png', size: MAX_SIZE_BYTES + 1 })).toHaveProperty('error')
  })

  it('rechaza cuerpos vacíos o mal formados', () => {
    expect(parsePresignBody(undefined)).toHaveProperty('error')
    expect(parsePresignBody('texto')).toHaveProperty('error')
    expect(parsePresignBody({})).toHaveProperty('error')
  })
})

describe('buildObjectKey', () => {
  it('genera el nombre en el servidor, dentro de products/ y con la extensión del tipo', () => {
    expect(buildObjectKey('image/jpeg', 'abc')).toBe('products/abc.jpg')
    expect(buildObjectKey('image/webp')).toMatch(/^products\/[0-9a-f-]{36}\.webp$/)
  })
})
