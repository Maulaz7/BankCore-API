import { useCallback } from 'react'
import { useQuery } from '@/hooks/useQuery'
import { listTransactions } from './transactionService'
import type { TransactionFilters } from './types'

export function useTransactions(
  numero: number,
  { pagina, tamanho, tipo }: TransactionFilters = {},
) {
  return useQuery(
    useCallback(
      (signal) => listTransactions(numero, { pagina, tamanho, tipo }, signal),
      [numero, pagina, tamanho, tipo],
    ),
  )
}
