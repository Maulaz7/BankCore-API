import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button/Button'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { paths } from '@/config/paths'
import { BalanceCard } from '@/features/accounts/BalanceCard'
import { useAccount } from '@/features/accounts/useAccount'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { CardSummary } from '@/features/cards/CardSummary'
import { StocksSummary } from '@/features/stocks/StocksSummary'
import { OperationDialog, type OperationKind } from '@/features/transactions/OperationDialog'
import { TransactionList } from '@/features/transactions/TransactionList'
import { useTransactions } from '@/features/transactions/useTransactions'
import styles from './DashboardPage.module.css'
import { MonthlyChart } from './MonthlyChart'
import { MonthTotalCard } from './MonthTotalCard'
import { useSummary } from './useSummary'

const RECENT_COUNT = 5

export function DashboardPage() {
  const accountNumber = useCurrentAccountNumber()
  const account = useAccount(accountNumber)
  const recent = useTransactions(accountNumber, { tamanho: RECENT_COUNT })
  const summary = useSummary(accountNumber)
  const [operation, setOperation] = useState<OperationKind>()

  return (
    <>
      <PageHeader title="Dashboard" description="Visão geral da sua conta." />
      <div className={styles.page}>
        <div className={styles.grid}>
          <div className={styles.totals}>
            <BalanceCard account={account} />
            <MonthTotalCard
              title="Entradas do mês"
              icon={TrendingUp}
              summary={summary}
              field="entradas"
            />
            <MonthTotalCard
              title="Saídas do mês"
              icon={TrendingDown}
              summary={summary}
              field="saidas"
            />
          </div>
          <div className={styles.actions}>
            <ButtonLink to={paths.transfers} icon={ArrowLeftRight}>
              Transferir
            </ButtonLink>
            <Button
              variant="secondary"
              icon={ArrowDownLeft}
              onClick={() => setOperation('deposit')}
            >
              Depositar
            </Button>
            <Button
              variant="secondary"
              icon={ArrowUpRight}
              onClick={() => setOperation('withdraw')}
            >
              Sacar
            </Button>
          </div>
          <MonthlyChart summary={summary} className={styles.chart} />
          <StocksSummary className={styles.stocks} />
          <div className={styles.side}>
            <CardSummary />
            <Card
              title="Últimas movimentações"
              action={
                <ButtonLink to={paths.statement} variant="ghost" size="sm">
                  Ver extrato
                </ButtonLink>
              }
            >
              <TransactionList transactions={recent} skeletonRows={RECENT_COUNT} />
            </Card>
          </div>
        </div>
      </div>

      {operation && (
        <OperationDialog
          kind={operation}
          accountNumber={accountNumber}
          onClose={() => setOperation(undefined)}
          onSuccess={() => {
            account.reload()
            recent.reload()
            summary.reload()
          }}
        />
      )}
    </>
  )
}
