import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminOrdersPage } from './AdminOrdersPage'
import type { Order, OrderStatus } from '../../types/order'

// onSnapshot simulado: guardamos el callback para poder "empujar" datos como lo haría Firestore.
let emit: (orders: Order[]) => void = () => {}
let emitError: (error: unknown) => void = () => {}
const pushOrders = (orders: Order[]) => act(() => emit(orders))
vi.mock('../../services/orderService', () => ({
  subscribeToOrders: vi.fn((_status: OrderStatus | undefined, onNext: (orders: Order[]) => void, onError: (e: unknown) => void) => {
    emit = onNext
    emitError = onError
    return vi.fn() // función de desuscripción
  }),
  updateOrderStatus: vi.fn(),
}))
import { subscribeToOrders, updateOrderStatus } from '../../services/orderService'

function orderFixture(overrides: Partial<Order> = {}): Order {
  return {
    id: 'abcdefgh1234',
    userId: 'uid-1',
    userEmail: 'cliente@test.com',
    items: [{ productId: 'p1', name: 'Remera', priceAtPurchase: 1000, quantity: 2 }],
    total: 2000,
    status: 'pending',
    createdAt: new Date('2026-12-07T10:00:00Z'),
    updatedAt: new Date('2026-12-07T10:00:00Z'),
    ...overrides,
  }
}

function renderPage(url = '/admin/orders') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <AdminOrdersPage />
    </MemoryRouter>,
  )
}

describe('<AdminOrdersPage />', () => {
  beforeEach(() => {
    vi.mocked(subscribeToOrders).mockClear()
    vi.mocked(updateOrderStatus).mockReset().mockResolvedValue(undefined)
  })

  it('muestra las órdenes que llegan por la suscripción en tiempo real', async () => {
    renderPage()
    expect(screen.getByText('Cargando órdenes…')).toBeInTheDocument()

    pushOrders([orderFixture()])

    expect(await screen.findByRole('button', { name: '#ABCDEFGH' })).toBeInTheDocument()
    expect(screen.getByText('cliente@test.com')).toBeInTheDocument()
  })

  it('una orden pendiente solo ofrece las transiciones válidas y cambia el estado', async () => {
    const user = userEvent.setup()
    renderPage()
    pushOrders([orderFixture()])

    const row = (await screen.findByRole('button', { name: '#ABCDEFGH' })).closest('tr') as HTMLElement
    expect(within(row).queryByRole('button', { name: /Completada/ })).not.toBeInTheDocument()

    await user.click(within(row).getByRole('button', { name: 'Pasar la orden #ABCDEFGH a En preparación' }))

    expect(updateOrderStatus).toHaveBeenCalledWith('abcdefgh1234', 'processing')
  })

  it('cancelar pide confirmación antes de cambiar el estado', async () => {
    const user = userEvent.setup()
    renderPage()
    pushOrders([orderFixture()])

    await user.click(await screen.findByRole('button', { name: 'Cancelar la orden #ABCDEFGH' }))
    expect(updateOrderStatus).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))
    expect(updateOrderStatus).toHaveBeenCalledWith('abcdefgh1234', 'cancelled')
  })

  it('las órdenes completadas o canceladas no tienen acciones (estado final)', async () => {
    renderPage()
    pushOrders([orderFixture({ status: 'completed' })])
    expect(await screen.findByText('Estado final')).toBeInTheDocument()
  })

  it('el filtro de la URL se pasa a la consulta', () => {
    renderPage('/admin/orders?status=processing')
    expect(subscribeToOrders).toHaveBeenCalledWith('processing', expect.any(Function), expect.any(Function))
  })

  it('si la suscripción falla, "Reintentar" abre una nueva', async () => {
    const user = userEvent.setup()
    renderPage()
    act(() => emitError({ code: 'failed-precondition' }))

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }))

    expect(subscribeToOrders).toHaveBeenCalledTimes(2)
  })

  it('si falla el cambio de estado muestra el error', async () => {
    const user = userEvent.setup()
    vi.mocked(updateOrderStatus).mockRejectedValue({ code: 'permission-denied' })
    renderPage()
    pushOrders([orderFixture()])

    await user.click(await screen.findByRole('button', { name: /a En preparación/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('#ABCDEFGH: No tenés permisos')
  })
})
