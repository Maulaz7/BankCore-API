import { ChartSpline } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { cx } from '@/utils/cx'
import { formatMonth } from '@/utils/date'
import { decimalToCents, formatCurrency } from '@/utils/money'
import { niceCeiling, smoothPath } from './curve'
import styles from './MonthlyChart.module.css'
import type { MonthSummary } from './types'
import type { useSummary } from './useSummary'

type MonthlyChartProps = {
  summary: ReturnType<typeof useSummary>
  className?: string
}

export function MonthlyChart({ summary, className }: MonthlyChartProps) {
  // After an operation, the previous chart stays until the new data arrives
  const data = summary.status === 'loading' ? summary.previous : undefined
  const meses = summary.status === 'success' ? summary.data.meses : data?.meses

  return (
    <Card title="Entradas e saídas em 12 meses" className={className}>
      {summary.status === 'error' ? (
        <ErrorState
          title="Não foi possível carregar o resumo"
          description={summary.error.message}
          onRetry={summary.reload}
        />
      ) : !meses ? (
        <div role="status">
          <span className="visually-hidden">Carregando resumo</span>
          <Skeleton height="21.25rem" />
        </div>
      ) : meses.some(({ entradas, saidas }) => decimalToCents(entradas) + decimalToCents(saidas)) ? (
        <Chart meses={meses} />
      ) : (
        <EmptyState
          icon={ChartSpline}
          title="Ainda não há o que mostrar"
          description="O gráfico aparece depois da primeira movimentação."
        />
      )}
    </Card>
  )
}

/** Units of the SVG, which stretches to fill the plot. */
const WIDTH = 1200
const HEIGHT = 200

const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

function Chart({ meses }: { meses: MonthSummary[] }) {
  const [selected, setSelected] = useState(meses.length - 1)
  const scrollerRef = useRef<HTMLDivElement>(null)

  // On small screens the chart scrolls: start at the current month
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (scroller) scroller.scrollLeft = scroller.scrollWidth
  }, [])

  const incoming = meses.map(({ entradas }) => decimalToCents(entradas))
  const outgoing = meses.map(({ saidas }) => decimalToCents(saidas))
  // In whole reais, so the scale shows round numbers
  const top = niceCeiling(Math.max(...incoming, ...outgoing) / 100)
  const height = (cents: number) => cents / 100 / top
  const toPath = (values: number[]) =>
    smoothPath(
      values.map((cents, i) => ({
        x: ((i + 0.5) * WIDTH) / values.length,
        y: HEIGHT * (1 - height(cents)),
      })),
    )

  const incomingPath = toPath(incoming)
  const month = meses[selected]
  const edge = WIDTH / meses.length / 2

  return (
    <>
      {/* Also works as the legend. Each month button already tells screen readers its values. */}
      <div className={styles.readout} aria-hidden="true">
        <p className={styles.month}>{formatMonth(month.mes, 'full')}</p>
        <p className={styles.series}>
          <span className={cx(styles.key, styles.incoming)} />
          Entradas <strong>{formatCurrency(month.entradas)}</strong>
        </p>
        <p className={styles.series}>
          <span className={cx(styles.key, styles.outgoing)} />
          Saídas <strong>{formatCurrency(month.saidas)}</strong>
        </p>
      </div>

      <div ref={scrollerRef} className={styles.scroller}>
        <div className={styles.chart}>
          <div className={styles.scale} aria-hidden="true">
            {[1, 0.5, 0].map((step) => (
              <span key={step} style={{ top: `calc(var(--plot-height) * ${1 - step})` }}>
                {compact.format(top * step)}
              </span>
            ))}
          </div>

          <div className={styles.plot} aria-hidden="true">
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
              {[0, 0.5, 1].map((step) => (
                <line
                  key={step}
                  x2={WIDTH}
                  y1={HEIGHT * step}
                  y2={HEIGHT * step}
                  className={styles.grid}
                />
              ))}
              <path d={`${incomingPath} V ${HEIGHT} H ${edge} Z`} className={styles.area} />
              <path d={incomingPath} className={cx(styles.line, styles.incoming)} />
              <path d={toPath(outgoing)} className={cx(styles.line, styles.outgoing)} />
            </svg>
            <div
              className={styles.cursor}
              style={{ left: `${((selected + 0.5) / meses.length) * 100}%` }}
            >
              <span
                className={cx(styles.dot, styles.incoming)}
                style={{ bottom: `${height(incoming[selected]) * 100}%` }}
              />
              <span
                className={cx(styles.dot, styles.outgoing)}
                style={{ bottom: `${height(outgoing[selected]) * 100}%` }}
              />
            </div>
          </div>

          <ul role="list" aria-label="Meses" className={styles.months}>
            {meses.map(({ mes, entradas, saidas }, index) => (
              <li key={mes}>
                <button
                  type="button"
                  aria-pressed={index === selected}
                  onClick={() => setSelected(index)}
                  onFocus={() => setSelected(index)}
                  onPointerEnter={() => setSelected(index)}
                >
                  <span aria-hidden="true">{formatMonth(mes, 'short')}</span>
                  <span className="visually-hidden">
                    {formatMonth(mes, 'full')}: entradas {formatCurrency(entradas)}, saídas{' '}
                    {formatCurrency(saidas)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}
