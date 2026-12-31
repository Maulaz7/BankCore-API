import { ArrowDownLeft, ArrowUpRight, ReceiptText } from 'lucide-react'
import { EntryList } from '@/components/ui/EntryList/EntryList'
import { formatCurrency } from '@/utils/money'
import { isCredit } from './isCredit'
import type { Transaction } from './types'
import type { useTransactions } from './useTransactions'

type TransactionListProps = {
  transactions: ReturnType<typeof useTransactions>
  skeletonRows: number
  emptyDescription?: string
}

export function TransactionList({
  transactions,
  skeletonRows,
  emptyDescription = 'Depósitos, saques e transferências aparecem aqui.',
}: TransactionListProps) {
  return (
    <EntryList
      entries={transactions}
      toEntry={toEntry}
      skeletonRows={skeletonRows}
      loadingLabel="Carregando movimentações"
      errorTitle="Não foi possível carregar as movimentações"
      empty={{ icon: ReceiptText, title: 'Nenhuma movimentação', description: emptyDescription }}
    />
  )
}

function toEntry({ tipo, descricao, valor, data }: Transaction) {
  const credit = isCredit(tipo)
  return {
    icon: credit ? ArrowDownLeft : ArrowUpRight,
    description: descricao,
    date: data,
    amount: `${credit ? '+' : '-'}${formatCurrency(valor)}`,
    isCredit: credit,
  }
}
