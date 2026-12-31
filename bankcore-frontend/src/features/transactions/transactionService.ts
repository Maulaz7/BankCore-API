import { api } from '@/services/api'
import { idempotent } from '@/services/idempotency'
import type { Page } from '@/services/types'
import type { Transaction, TransactionFilters } from './types'

/** Newest first. */
export async function listTransactions(
  numero: number,
  filters: TransactionFilters = {},
  signal?: AbortSignal,
): Promise<Page<Transaction>> {
  const { data } = await api.get<Page<Transaction>>(`/contas/${numero}/movimentacoes`, {
    params: filters,
    signal,
  })
  return data
}

export async function deposit(
  numero: number,
  valor: string,
  idempotencyKey: string,
): Promise<Transaction> {
  const { data } = await api.post<Transaction>(
    `/contas/${numero}/depositos`,
    { valor },
    idempotent(idempotencyKey),
  )
  return data
}

export async function withdraw(
  numero: number,
  valor: string,
  idempotencyKey: string,
): Promise<Transaction> {
  const { data } = await api.post<Transaction>(
    `/contas/${numero}/saques`,
    { valor },
    idempotent(idempotencyKey),
  )
  return data
}
