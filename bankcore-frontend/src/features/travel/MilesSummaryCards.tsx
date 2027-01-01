import { Plane } from 'lucide-react'
import { useState } from 'react'
import { Card } from '@/components/ui/Card/Card'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { useCurrentSession } from '@/features/auth/sessionContext'
import { latestData } from '@/hooks/useQuery'
import { formatMiles } from '@/utils/miles'
import styles from './MilesSummaryCards.module.css'
import { travelPackages } from './travelData'
import { useMilesSummary } from './useTravel'

const periods = [
  { value: '30', label: '30 dias' },
  { value: '90', label: '90 dias' },
  { value: '365', label: '12 meses' },
]

/** Balance, and what came in and out of it. */
export function MilesSummaryCards() {
  const { numero, titular } = useCurrentSession()
  const [period, setPeriod] = useState('365')
  const summary = useMilesSummary(numero, Number(period))
  const data = latestData(summary)

  if (summary.status === 'error') {
    return (
      <Card>
        <ErrorState
          title="Não foi possível carregar suas milhas"
          description={summary.error.message}
          onRetry={summary.reload}
        />
      </Card>
    )
  }

  const reachable = travelPackages.filter(({ miles }) => data && miles <= data.balance).length

  return (
    <div className={styles.grid}>
      <section aria-label="Saldo de milhas" className={styles.member}>
        <p className={styles.program}>
          <Plane size={20} aria-hidden="true" />
          BankCore Travel
        </p>
        <div>
          <p>Saldo de milhas</p>
          <p className={styles.balance}>
            {data ? formatMiles(data.balance) : <Loading label="Carregando saldo de milhas" />}
          </p>
          {data && <p>{describeReach(reachable)}</p>}
        </div>
        <p className={styles.holder}>
          {titular} · Conta {numero}
        </p>
      </section>

      <Card title="Movimento no período">
        <SegmentedControl
          label="Período das milhas"
          options={periods}
          value={period}
          onChange={setPeriod}
        />
        <dl className={styles.totals}>
          <div>
            <dt>Milhas acumuladas</dt>
            <dd className={styles.earned}>
              {data ? formatMiles(data.earned) : <Loading label="Carregando milhas acumuladas" />}
            </dd>
          </div>
          <div>
            <dt>Milhas utilizadas</dt>
            <dd>
              {data ? formatMiles(data.redeemed) : <Loading label="Carregando milhas utilizadas" />}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  )
}

function Loading({ label }: { label: string }) {
  return (
    <>
      <span className="visually-hidden">{label}</span>
      <Skeleton width="10rem" />
    </>
  )
}

function describeReach(reachable: number): string {
  if (reachable === 0) return 'Continue acumulando para resgatar seu primeiro destino.'
  const destinations = reachable === 1 ? '1 destino' : `${reachable} destinos`
  return `Suficiente para ${destinations} do catálogo.`
}
