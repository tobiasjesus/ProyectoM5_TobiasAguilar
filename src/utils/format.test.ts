import { describe, expect, it } from 'vitest'
import { formatOrderNumber, formatPrice } from './format'

describe('formatPrice', () => {
  it('muestra enteros sin decimales y conserva los centavos (no redondea)', () => {
    // \u00a0 = espacio no separable que usa Intl entre el símbolo y el número
    expect(formatPrice(15999).replace(/\u00a0/g, ' ')).toBe('$ 15.999')
    expect(formatPrice(1234.5).replace(/\u00a0/g, ' ')).toBe('$ 1.234,50')
  })
})

describe('formatOrderNumber', () => {
  it('muestra los primeros 8 caracteres en mayúsculas', () => {
    expect(formatOrderNumber('abcdefghijklmnop')).toBe('#ABCDEFGH')
  })
})
