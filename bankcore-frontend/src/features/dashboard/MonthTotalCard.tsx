import { ArrowDown, ArrowUp, type LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/Card/Card'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { cx } from '@/utils/cx'
import { formatMonth } from '@/utils/date'
import { decimalToCents, formatCurrency } from '@/utils/money'
import styles from './MonthTotalCard.module.css'
import type { MonthSummary } from './types'
import type { useSummary } from './useSummary'

type MonthTotalCardProps = {
  title: string
  icon: LucideIcon
  summary: ReturnType<typeof useSummary>
  field: 'entradas' | 'saidas'
}

/** Total of the current month, compared with the previous one. */
export function MonthTotalCard({ title, icon, summary, field }: MonthTotalCardProps) {
  const data = summary.status === 'loading' ? summary.previous : undefined
  const meses = summary.status === 'success' ? summary.data.meses : data?.meses
  const [previous, current] = meses?.slice(-2) ?? []

  return (
    <Card title={title} icon={icon}>
      {current && previous ? (
        <>
          <p className={styles.total}>{formatCurrency(current[field])}</p>
          <Change current={current} previous={previous} field={field} />
        </>
      ) : summary.status === 'error' ? (
        // The chart explains the failure and offers the retry
        <p className={styles.note}>Indisponível no momento</p>
      ) : (
        <div role="status" className={styles.loading}>
          <span className="visually-hidden">Carregando {title.toLowerCase()}</span>
          <Skeleton width="10rem" height="2.1875rem" />
          <Skeleton width="8rem" height="1.3125rem" />
        </div>
      )}
    </Card>
  )
}

type ChangeProps = {
  current: MonthSummary
  previous: MonthSummary
  field: 'entradas' | 'saidas'
}

function Change({ current, previous, field }: ChangeProps) {
  const before = decimalToCents(previous[field])
  const month = formatMonth(previous.mes, 'long')
  if (before === 0) return <p className={styles.note}>Nada em {month}</p>

  const percent = Math.round(((decimalToCents(current[field]) - before) / before) * 100)
  if (percent === 0) return <p className={styles.note}>Igual a {month}</p>

  const rose = percent > 0
  // Spending more is not good news
  const isGood = rose === (field === 'entradas')
  const Icon = rose ? ArrowUp : ArrowDown
  return (
    <p className={styles.note}>
      <span className={cx(styles.change, isGood ? styles.good : styles.bad)}>
        <Icon size={14} aria-hidden="true" />
        {Math.abs(percent).toLocaleString('pt-BR')}%
      </span>{' '}
      {rose ? 'a mais' : 'a menos'} que em {month}
    </p>
  )
}
