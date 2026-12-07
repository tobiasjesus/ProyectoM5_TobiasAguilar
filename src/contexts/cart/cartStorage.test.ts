import { describe, expect, it } from 'vitest'
import { CART_STORAGE_KEY, loadCartFromStorage, saveCartToStorage } from './cartStorage'
import { cartReducer, initialCartState } from './cartReducer'
import { productFixture } from '../../test/fixtures'

describe('persistencia del carrito en localStorage', () => {
  it('guarda y vuelve a cargar el carrito restaurando las fechas como Date', () => {
    const state = cartReducer(initialCartState, { type: 'ADD_ITEM', payload: productFixture({ price: 2500 }) })
    saveCartToStorage(state)

    const loaded = loadCartFromStorage()

    expect(loaded.items).toHaveLength(1)
    expect(loaded.items[0].addedAt).toBeInstanceOf(Date)
    expect(loaded.items[0].product.createdAt).toBeInstanceOf(Date)
    expect(loaded.total).toBe(2500)
  })

  it('recalcula el total en vez de confiar en el valor guardado', () => {
    const state = cartReducer(initialCartState, { type: 'ADD_ITEM', payload: productFixture({ price: 1000 }) })
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: state.items, total: 1 }))
    expect(loadCartFromStorage().total).toBe(1000)
  })

  it('con JSON roto arranca con el carrito vacío (no rompe la app)', () => {
    localStorage.setItem(CART_STORAGE_KEY, '{esto no es json')
    expect(loadCartFromStorage()).toEqual(initialCartState)
  })

  it('descarta items inválidos (editados a mano) y conserva los válidos', () => {
    const valid = cartReducer(initialCartState, { type: 'ADD_ITEM', payload: productFixture() }).items[0]
    const invalid = { ...valid, quantity: -3 }
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: [valid, invalid, 'basura'] }))
    expect(loadCartFromStorage().items).toHaveLength(1)
  })

  it('sin datos guardados devuelve el estado inicial', () => {
    expect(loadCartFromStorage()).toEqual(initialCartState)
  })
})
