import { api } from '@/services/api'
import type { NewAccount } from '@/features/auth/types'
import type { Account, AccountHolder } from './types'

/** The API chooses the account number, which the customer needs to sign in. */
export async function openAccount(account: NewAccount): Promise<AccountHolder> {
  const { data } = await api.post<AccountHolder>('/contas', account)
  return data
}

export async function getAccount(numero: number, signal?: AbortSignal): Promise<Account> {
  const { data } = await api.get<Account>(`/contas/${numero}`, { signal })
  return data
}

/** Lets the user check who will receive a transfer, without exposing the balance. */
export async function getAccountHolder(numero: number): Promise<AccountHolder> {
  const { data } = await api.get<AccountHolder>(`/contas/${numero}/titular`)
  return data
}
