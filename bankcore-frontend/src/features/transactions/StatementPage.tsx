import { Navigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card/Card'
import { FormField } from '@/components/ui/FormField/FormField'
import { Pagination } from '@/components/ui/Pagination/Pagination'
import { Select } from '@/components/ui/Select/Select'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import styles from './StatementPage.module.css'
import { TransactionList } from './TransactionList'
import type { TransactionType } from './types'
import { useTransactions } from './useTransactions'

const PAGE_SIZE = 10

const typeLabels: Record<TransactionType, string> = {
  DEPOSITO: 'Depósitos',
  SAQUE: 'Saques',
  TRANSFERENCIA_ENVIADA: 'Transferências enviadas',
  TRANSFERENCIA_RECEBIDA: 'Transferências recebidas',
  PAGAMENTO_FATURA: 'Pagamentos de fatura',
}

/** The filter and page live in the URL, so reload, back and shared links keep them. */
export function StatementPage() {
  const accountNumber = useCurrentAccountNumber()
  const [searchParams, setSearchParams] = useSearchParams()
  const tipo = parseType(searchParams.get('tipo'))
  const page = parsePage(searchParams.get('pagina'))

  const transactions = useTransactions(accountNumber, {
    pagina: page - 1,
    tamanho: PAGE_SIZE,
    tipo,
  })

  // While loading, the last known total keeps the pagination in place
  const known =
    transactions.status === 'success'
      ? transactions.data
      : transactions.status === 'loading'
        ? transactions.previous
        : undefined
  const totalPages = Math.max(1, Math.ceil((known?.total ?? 0) / PAGE_SIZE))

  if (transactions.status === 'success' && page > totalPages) {
    return <Navigate to={{ search: toSearch(tipo, totalPages) }} replace />
  }

  return (
    <>
      <PageHeader title="Extrato" description="Acompanhe as movimentações da conta." />
      <Card title="Movimentações">
        <div className={styles.filter}>
          <FormField label="Tipo">
            <Select
              value={tipo ?? ''}
              onChange={(event) =>
                setSearchParams(toSearch(parseType(event.target.value), 1), { replace: true })
              }
            >
              <option value="">Todas</option>
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
        <TransactionList
          transactions={transactions}
          skeletonRows={PAGE_SIZE}
          emptyDescription={tipo && 'Não há movimentações deste tipo. Escolha outro filtro.'}
        />
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={(next) => setSearchParams(toSearch(tipo, next))}
        />
      </Card>
    </>
  )
}

function parseType(value: string | null): TransactionType | undefined {
  return value && Object.hasOwn(typeLabels, value) ? (value as TransactionType) : undefined
}

function parsePage(value: string | null): number {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 ? page : 1
}

function toSearch(tipo: TransactionType | undefined, page: number): string {
  const params = new URLSearchParams()
  if (tipo) params.set('tipo', tipo)
  if (page > 1) params.set('pagina', String(page))
  return params.toString()
}
