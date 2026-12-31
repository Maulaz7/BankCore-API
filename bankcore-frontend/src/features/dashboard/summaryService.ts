import { api } from '@/services/api'
import type { AccountSummary } from './types'

export async function getSummary(numero: number, signal?: AbortSignal): Promise<AccountSummary> {
  const { data } = await api.get<AccountSummary>(`/contas/${numero}/resumo`, { signal })
  return data
}
