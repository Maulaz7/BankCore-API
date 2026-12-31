import { useState, type PointerEvent } from 'react'
import { formatDateTime, formatDay, formatTime } from '@/utils/date'
import { centsToDecimal, decimalToCents, formatCurrency } from '@/utils/money'
import styles from './PriceChart.module.css'
import type { StockHistory } from './types'

/** Units of the SVG, which stretches to fill the plot. */
const WIDTH = 1000
const HEIGHT = 240

type PriceChartProps = {
  history: StockHistory
  stockName: string
}

export function PriceChart({ history, stockName }: PriceChartProps) {
  const { pontos, periodo } = history
  const last = pontos.length - 1
  /** Undefined shows the current price. */
  const [chosen, setChosen] = useState<number>()
  const selected = Math.min(chosen ?? last, last)

  const prices = pontos.map(({ preco }) => decimalToCents(preco))
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  // Price charts do not start at zero: the variation would be invisible
  const margin = Math.max(Math.round((max - min) * 0.1), 1)
  const bottom = min - margin
  const top = max + margin
  const height = (cents: number) => (cents - bottom) / (top - bottom)

  const line = prices
    .map((cents, i) => {
      const y = (HEIGHT * (1 - height(cents))).toFixed(1)
      return `${i === 0 ? 'M' : 'L'} ${((i / last) * WIDTH).toFixed(1)} ${y}`
    })
    .join(' ')

  const point = pontos[selected]
  const formatAxis = periodo === 'DIA' ? formatTime : formatDay
  const describe = (index: number) =>
    `${formatDateTime(pontos[index].data)}: ${formatCurrency(pontos[index].preco)}`

  const pickAtPointer = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - left) / width
    setChosen(Math.min(last, Math.max(0, Math.round(ratio * last))))
  }

  return (
    <div>
      <p className={styles.readout} aria-hidden="true">
        <strong>{formatCurrency(point.preco)}</strong> {formatDateTime(point.data)}
      </p>
      <div className={styles.chart}>
        <div className={styles.scale} aria-hidden="true">
          {[top, (top + bottom) / 2, bottom].map((cents, i) => (
            <span key={i}>{formatCurrency(centsToDecimal(Math.round(cents)))}</span>
          ))}
        </div>
        <div
          className={styles.plot}
          onPointerMove={pickAtPointer}
          onPointerDown={pickAtPointer}
          onPointerLeave={() => setChosen(undefined)}
        >
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {[0, 0.5, 1].map((step) => (
              <line
                key={step}
                x2={WIDTH}
                y1={HEIGHT * step}
                y2={HEIGHT * step}
                className={styles.grid}
              />
            ))}
            <path d={`${line} V ${HEIGHT} H 0 Z`} className={styles.area} />
            <path d={line} className={styles.line} />
          </svg>
          <div className={styles.cursor} style={{ left: `${(selected / last) * 100}%` }}>
            <span
              className={styles.dot}
              style={{ bottom: `${height(prices[selected]) * 100}%` }}
            />
          </div>
          {/* Arrow keys move through the points and screen readers announce each one */}
          <input
            type="range"
            className="visually-hidden"
            aria-label={`Preço de ${stockName} no período`}
            aria-valuetext={describe(selected)}
            min={0}
            max={last}
            value={selected}
            onChange={(event) => setChosen(Number(event.target.value))}
            onBlur={() => setChosen(undefined)}
          />
        </div>
        <div className={styles.dates} aria-hidden="true">
          {[0, Math.round(last / 2), last].map((index) => (
            <span key={index}>{formatAxis(pontos[index].data)}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
