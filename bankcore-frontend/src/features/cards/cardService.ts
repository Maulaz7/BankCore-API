import type { Transaction } from '@/features/transactions/types'
import { api } from '@/services/api'
import { idempotent } from '@/services/idempotency'
import type { Page } from '@/services/types'
import type { CardEntry, CreditCard, Purchase, PurchaseReceipt } from './types'

/** Resolves with null when the account has no card yet. */
export async function getCard(numero: number, signal?: AbortSignal): Promise<CreditCard | null> {
  const { data, status } = await api.get<CreditCard>(`/contas/${numero}/cartao`, { signal })
  return status === 204 ? null : data
}

/** Asking again returns the same card. */
export async function requestCard(numero: number): Promise<CreditCard> {
  const { data } = await api.post<CreditCard>(`/contas/${numero}/cartao`)
  return data
}

export async function getCardNumber(numero: number): Promise<string> {
  const { data } = await api.get<{ numero: string }>(`/contas/${numero}/cartao/numero`)
  return data.numero
}

export async function setCardBlocked(numero: number, bloqueado: boolean): Promise<CreditCard> {
  const { data } = await api.put<CreditCard>(`/contas/${numero}/cartao/bloqueio`, { bloqueado })
  return data
}

/** Newest first. */
export async function listCardEntries(
  numero: number,
  page: { pagina: number; tamanho: number },
  signal?: AbortSignal,
): Promise<Page<CardEntry>> {
  const { data } = await api.get<Page<CardEntry>>(`/contas/${numero}/cartao/lancamentos`, {
    params: page,
    signal,
  })
  return data
}

export async function purchase(
  numero: number,
  request: Purchase,
  idempotencyKey: string,
): Promise<PurchaseReceipt> {
  const { data } = await api.post<PurchaseReceipt>(
    `/contas/${numero}/cartao/compras`,
    request,
    idempotent(idempotencyKey),
  )
  return data
}

/** Pays with the account balance. Resolves with the transaction of the statement. */
export async function payBill(
  numero: number,
  valor: string,
  idempotencyKey: string,
): Promise<Transaction> {
  const { data } = await api.post<Transaction>(
    `/contas/${numero}/cartao/pagamentos`,
    { valor },
    idempotent(idempotencyKey),
  )
  return data
}
