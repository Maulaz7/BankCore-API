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
import type { PackagePrices } from './types'
import { useMilesSummary } from './useTravel'

const periods = [
  { value: '30', label: '30 dias' },
  { value: '90', label: '90 dias' },
  { value: '365', label: '12 meses' },
]

/** Balance, and what came in and out of it. */
export function MilesSummaryCards({ prices }: { prices?: PackagePrices }) {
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
            {data ? formatMiles(data.saldo) : <Loading label="Carregando saldo de milhas" />}
          </p>
          <p>{data && prices ? describeReach(prices, data.saldo) : <>&nbsp;</>}</p>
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
              {data ? formatMiles(data.acumuladas) : <Loading label="Carregando milhas acumuladas" />}
            </dd>
          </div>
          <div>
            <dt>Milhas utilizadas</dt>
            <dd>
              {data ? formatMiles(data.utilizadas) : <Loading label="Carregando milhas utilizadas" />}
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
      {/* One line of text, so nothing moves when the number arrives */}
      <Skeleton width="10rem" height="1lh" />
    </>
  )
}

function describeReach(prices: PackagePrices, balance: number): string {
  const reachable = Object.values(prices).filter((price) => price <= balance).length
  if (reachable === 0) return 'Continue acumulando para resgatar seu primeiro destino.'
  const destinations = reachable === 1 ? '1 destino' : `${reachable} destinos`
  return `Suficiente para ${destinations} do catálogo.`
}
