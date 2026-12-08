import { useAsync } from '../../hooks/useAsync'
import { getOrdersForDashboard } from '../../services/orderService'
import { computeDashboardStats } from '../../utils/dashboard'
import { getFirestoreErrorMessage } from '../../utils/firestoreErrors'
import { formatPrice } from '../../utils/format'
import { StatTile } from '../../components/dashboard/StatTile'
import { BarChartCard } from '../../components/dashboard/BarChartCard'
import { LoadingState } from '../../components/feedback/LoadingState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { EmptyState } from '../../components/feedback/EmptyState'

const formatCount = (value: number) => value.toLocaleString('es-AR')

// Extra credit 1: métricas de ventas. La página solo pide los datos y los muestra;
// el cálculo vive en computeDashboardStats (función pura y testeada).
export function AdminDashboardPage() {
  const { state, retry } = useAsync(getOrdersForDashboard)

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-neutral-600">Las órdenes canceladas no suman a las ventas ni a los productos vendidos.</p>
      </div>

      {state.status === 'loading' && <LoadingState message="Calculando métricas…" />}
      {state.status === 'error' && (
        <ErrorState message={getFirestoreErrorMessage(state.error, 'No pudimos cargar las métricas.')} onRetry={retry} />
      )}
      {state.status === 'success' && state.data.length === 0 && (
        <EmptyState title="Todavía no hay órdenes" description="Las métricas aparecen con la primera compra." />
      )}
      {state.status === 'success' && state.data.length > 0 && <DashboardContent stats={computeDashboardStats(state.data)} />}
    </section>
  )
}

function DashboardContent({ stats }: { stats: ReturnType<typeof computeDashboardStats> }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Ventas totales" value={formatPrice(stats.revenue)} hint="Sin canceladas" />
        <StatTile label="Órdenes" value={formatCount(stats.validOrders)} hint="Sin canceladas" />
        <StatTile label="Ticket promedio" value={formatPrice(stats.averageTicket)} />
        <StatTile label="Pendientes" value={formatCount(stats.pendingOrders)} hint="Para preparar" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="xl:col-span-2">
          <BarChartCard
            title="Ventas de los últimos 14 días"
            description="Total vendido por día (ARS)."
            data={stats.salesByDay}
            categoryKey="label"
            valueKey="total"
            valueLabel="Ventas"
            formatValue={formatPrice}
          />
        </div>
        <BarChartCard
          title="Órdenes por estado"
          description="Cantidad de órdenes en cada estado (incluye canceladas)."
          data={stats.ordersByStatus}
          categoryKey="label"
          valueKey="count"
          valueLabel="Órdenes"
          formatValue={formatCount}
          layout="horizontal-bars"
        />
        {stats.topProducts.length > 0 && (
          <BarChartCard
            title="Productos más vendidos"
            description="Unidades vendidas (top 5)."
            data={stats.topProducts}
            categoryKey="name"
            valueKey="units"
            valueLabel="Unidades"
            formatValue={formatCount}
            layout="horizontal-bars"
          />
        )}
      </div>
    </>
  )
}
