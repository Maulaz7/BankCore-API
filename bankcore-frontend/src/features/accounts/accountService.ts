import { api } from '@/services/api'
import type { Account, AccountHolder } from './types'

export async function getAccount(numero: number, signal?: AbortSignal): Promise<Account> {
  const { data } = await api.get<Account>(`/contas/${numero}`, { signal })
  return data
}

/** Lets the user check who will receive a transfer, without exposing the balance. */
export async function getAccountHolder(numero: number): Promise<AccountHolder> {
  const { data } = await api.get<AccountHolder>(`/contas/${numero}/titular`)
  return data
}
