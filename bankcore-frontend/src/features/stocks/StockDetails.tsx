import { Card } from '@/components/ui/Card/Card'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import { cx } from '@/utils/cx'
import { decimalToCents, formatCurrency } from '@/utils/money'
import { PriceChange } from './PriceChange'
import { PriceChart } from './PriceChart'
import styles from './StockDetails.module.css'
import type { Stock, StockPeriod } from './types'
import { useStockHistory } from './useStocks'

const periods: { value: StockPeriod; label: string; description: string }[] = [
  { value: 'DIA', label: 'Dia', description: 'hoje' },
  { value: 'SEMANA', label: 'Semana', description: 'em 7 dias' },
  { value: 'MES', label: 'Mês', description: 'em 30 dias' },
  { value: 'ANO', label: 'Ano', description: 'em 12 meses' },
]

type StockDetailsProps = {
  stock: Stock
  period: StockPeriod
  onPeriodChange: (period: StockPeriod) => void
}

export function StockDetails({ stock, period, onPeriodChange }: StockDetailsProps) {
  const history = useStockHistory(stock.codigo, period)
  useAutoRefresh(history.reload)

  // The last chart stays during a refresh, even a failed one, but never under the name of
  // another stock. The list warns when the prices are out of date.
  const latest = history.status === 'success' ? history.data : history.previous
  const data =
    latest?.codigo === stock.codigo && latest.periodo === period ? latest : undefined
  const { description } = periods.find(({ value }) => value === period)!

  return (
    <Card title={stock.nome}>
      <p className={styles.sector}>
        {stock.codigo} · {stock.setor}
      </p>
      <p className={styles.price}>{formatCurrency(stock.preco)}</p>
      <p className={styles.change}>
        {data ? (
          <>
            <PriceChange percent={changeOf(data.pontos)} /> {description}
          </>
        ) : (
          // Keeps the height of the line
          <span aria-hidden="true">&nbsp;</span>
        )}
      </p>

      <div role="group" aria-label="Período do gráfico" className={styles.periods}>
        {periods.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === period}
            className={cx(styles.period, value === period && styles.selected)}
            onClick={() => onPeriodChange(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {data ? (
        <PriceChart history={data} stockName={stock.nome} />
      ) : history.status === 'error' ? (
        <ErrorState
          title="Não foi possível carregar o gráfico"
          description={history.error.message}
          onRetry={history.reload}
        />
      ) : (
        <div role="status">
          <span className="visually-hidden">Carregando gráfico</span>
          <Skeleton height="18.875rem" />
        </div>
      )}
    </Card>
  )
}

function changeOf(points: { preco: string }[]): number {
  const first = decimalToCents(points[0].preco)
  const last = decimalToCents(points[points.length - 1].preco)
  return ((last - first) / first) * 100
}
