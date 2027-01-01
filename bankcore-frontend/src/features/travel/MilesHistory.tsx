import { Gift, Plane, ReceiptText, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { Card } from '@/components/ui/Card/Card'
import { EntryList } from '@/components/ui/EntryList/EntryList'
import { Pagination } from '@/components/ui/Pagination/Pagination'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { latestData } from '@/hooks/useQuery'
import { formatMiles } from '@/utils/miles'
import type { MilesEntry } from './types'
import { useMilesHistory } from './useTravel'

const PAGE_SIZE = 6

export function MilesHistory() {
  const accountNumber = useCurrentAccountNumber()
  const [page, setPage] = useState(1)
  const history = useMilesHistory(accountNumber, page - 1, PAGE_SIZE)
  const total = latestData(history)?.total ?? 0

  return (
    <Card title="Histórico de milhas">
      <EntryList
        entries={history}
        toEntry={toEntry}
        skeletonRows={PAGE_SIZE}
        loadingLabel="Carregando histórico de milhas"
        errorTitle="Não foi possível carregar o histórico"
        empty={{
          icon: ReceiptText,
          title: 'Nenhuma movimentação',
          description: 'As milhas acumuladas e os resgates aparecem aqui.',
        }}
      />
      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onPageChange={setPage} />
    </Card>
  )
}

const icons = { BONUS: Gift, COMPRA: ShoppingBag, RESGATE: Plane }

function toEntry({ tipo, descricao, data, milhas }: MilesEntry) {
  const isCredit = tipo !== 'RESGATE'
  return {
    icon: icons[tipo],
    description: descricao,
    date: data,
    amount: `${isCredit ? '+' : '-'}${formatMiles(milhas)}`,
    isCredit,
  }
}
