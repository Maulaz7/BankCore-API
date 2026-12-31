import { ReceiptText } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { TransactionItem } from './TransactionItem'
import styles from './TransactionList.module.css'
import type { useTransactions } from './useTransactions'

type TransactionListProps = {
  transactions: ReturnType<typeof useTransactions>
  /** Rows shown while loading. Match the page size to avoid layout shifts. */
  skeletonRows?: number
  emptyDescription?: string
}

export function TransactionList({
  transactions,
  skeletonRows = 5,
  emptyDescription = 'Depósitos, saques e transferências aparecem aqui.',
}: TransactionListProps) {
  if (transactions.status === 'loading') {
    return (
      <div role="status">
        <span className="visually-hidden">Carregando movimentações</span>
        {Array.from({ length: skeletonRows }, (_, index) => (
          <div key={index} className={styles.skeletonRow}>
            <Skeleton width="60%" />
            <Skeleton width="5rem" />
          </div>
        ))}
      </div>
    )
  }

  if (transactions.status === 'error') {
    return (
      <ErrorState
        title="Não foi possível carregar as movimentações"
        description={transactions.error.message}
        onRetry={transactions.reload}
      />
    )
  }

  const { itens } = transactions.data
  if (itens.length === 0) {
    return (
      <EmptyState
        icon={ReceiptText}
        title="Nenhuma movimentação"
        description={emptyDescription}
      />
    )
  }

  return (
    // Safari drops the list semantics of a styled list unless the role is explicit
    <ul role="list" className={styles.list}>
      {itens.map((transaction) => (
        <TransactionItem key={transaction.id} transaction={transaction} />
      ))}
    </ul>
  )
}
