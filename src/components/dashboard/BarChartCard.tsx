import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

// Color de las barras: #A35600 (brand-700). El naranja de marca #EF8800 no llega al
// contraste 3:1 contra blanco que exige WCAG para elementos gráficos.
const BAR_COLOR = '#A35600'
const AXIS_TEXT = '#525252' // texto de ejes en tinta neutra (nunca del color de la serie)

type ChartRow = Record<string, string | number>

interface BarChartCardProps {
  title: string
  description: string
  data: ChartRow[]
  categoryKey: string // campo con la etiqueta (eje de categorías)
  valueKey: string // campo numérico (largo de la barra)
  valueLabel: string
  formatValue: (value: number) => string
  layout?: 'vertical-bars' | 'horizontal-bars'
}

// Gráfico de UNA serie (sin leyenda: el título dice qué es) + tabla equivalente
// para lectores de pantalla y para quien prefiera leer los números.
export function BarChartCard({
  title,
  description,
  data,
  categoryKey,
  valueKey,
  valueLabel,
  formatValue,
  layout = 'vertical-bars',
}: BarChartCardProps) {
  const horizontal = layout === 'horizontal-bars'
  return (
    <figure className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <figcaption>
        <h2 className="font-bold">{title}</h2>
        <p className="text-sm text-neutral-600">{description}</p>
      </figcaption>
      <div aria-hidden="true" className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 8, right: 16, bottom: 0, left: horizontal ? 8 : 0 }}
          >
            <CartesianGrid stroke="#e5e5e5" vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" allowDecimals={false} tick={{ fill: AXIS_TEXT, fontSize: 12 }} />
                <YAxis type="category" dataKey={categoryKey} width={140} tick={{ fill: AXIS_TEXT, fontSize: 12 }} />
              </>
            ) : (
              <>
                <XAxis dataKey={categoryKey} tick={{ fill: AXIS_TEXT, fontSize: 12 }} interval="preserveStartEnd" />
                <YAxis tickFormatter={(v: number) => formatValue(v)} width={90} tick={{ fill: AXIS_TEXT, fontSize: 12 }} />
              </>
            )}
            <Tooltip
              cursor={{ fill: 'rgba(0,0,0,0.05)' }}
              formatter={(value) => [formatValue(Number(value)), valueLabel]}
            />
            <Bar
              dataKey={valueKey}
              fill={BAR_COLOR}
              maxBarSize={36}
              radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-brand-700">Ver como tabla</summary>
        <table className="mt-2 w-full">
          <caption className="sr-only">{title}</caption>
          <tbody>
            {data.map((row) => (
              <tr key={String(row[categoryKey])} className="border-t border-neutral-200">
                <th scope="row" className="py-1 text-left font-normal">{String(row[categoryKey])}</th>
                <td className="py-1 text-right font-semibold">{formatValue(Number(row[valueKey]))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
