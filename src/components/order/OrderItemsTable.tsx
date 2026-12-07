import type { OrderItemSnapshot } from '../../types/order'
import { formatPrice } from '../../utils/format'

// Presentacional: muestra la "foto" de los ítems guardada en la orden.
export function OrderItemsTable({ items, total }: { items: OrderItemSnapshot[]; total: number }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Productos de la orden</caption>
        <thead className="bg-neutral-50 text-neutral-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Producto</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Precio</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Cant.</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.productId} className="border-t border-neutral-200">
              <td className="px-4 py-3">{item.name}</td>
              <td className="px-4 py-3 text-right">{formatPrice(item.priceAtPurchase)}</td>
              <td className="px-4 py-3 text-right">{item.quantity}</td>
              <td className="px-4 py-3 text-right font-semibold">{formatPrice(item.priceAtPurchase * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-neutral-300">
            <th scope="row" colSpan={3} className="px-4 py-3 text-right text-base">Total</th>
            <td className="px-4 py-3 text-right text-lg font-extrabold">{formatPrice(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
