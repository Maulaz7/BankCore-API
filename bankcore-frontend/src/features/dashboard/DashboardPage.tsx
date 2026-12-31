import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button/Button'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { paths } from '@/config/paths'
import { BalanceCard } from '@/features/accounts/BalanceCard'
import { useAccount } from '@/features/accounts/useAccount'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { OperationDialog, type OperationKind } from '@/features/transactions/OperationDialog'
import { TransactionList } from '@/features/transactions/TransactionList'
import { useTransactions } from '@/features/transactions/useTransactions'
import styles from './DashboardPage.module.css'

const RECENT_COUNT = 5

export function DashboardPage() {
  const accountNumber = useCurrentAccountNumber()
  const account = useAccount(accountNumber)
  const recent = useTransactions(accountNumber, { tamanho: RECENT_COUNT })
  const [operation, setOperation] = useState<OperationKind>()

  return (
    <>
      <PageHeader title="Dashboard" description="Visão geral da sua conta." />
      <div className={styles.sections}>
        <BalanceCard
          account={account}
          actions={
            <>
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
            </>
          }
        />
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

      {operation && (
        <OperationDialog
          kind={operation}
          accountNumber={accountNumber}
          onClose={() => setOperation(undefined)}
          onSuccess={() => {
            account.reload()
            recent.reload()
          }}
        />
      )}
    </>
  )
}
