import { api } from '@/services/api'
import { idempotent } from '@/services/idempotency'
import type { Page } from '@/services/types'
import type { MilesEntry, MilesSummary, PackagePrices } from './types'

type PageRequest = { pagina: number; tamanho: number }

export async function getPackagePrices(signal?: AbortSignal): Promise<PackagePrices> {
  const { data } = await api.get<{ codigo: string; milhas: number }[]>('/viagens', { signal })
  return Object.fromEntries(data.map(({ codigo, milhas }) => [codigo, milhas]))
}

/** The balance is the current one. The other totals cover the last `dias` days. */
export async function getMilesSummary(
  numero: number,
  dias: number,
  signal?: AbortSignal,
): Promise<MilesSummary> {
  const { data } = await api.get<MilesSummary>(`/contas/${numero}/milhas`, {
    params: { dias },
    signal,
  })
  return data
}

/** Newest first. */
export async function listMiles(
  numero: number,
  page: PageRequest,
  signal?: AbortSignal,
): Promise<Page<MilesEntry>> {
  const { data } = await api.get<Page<MilesEntry>>(`/contas/${numero}/milhas/movimentacoes`, {
    params: page,
    signal,
  })
  return data
}

/** Newest first. */
export async function listRewards(
  numero: number,
  page: PageRequest,
  signal?: AbortSignal,
): Promise<Page<MilesEntry>> {
  const { data } = await api.get<Page<MilesEntry>>(`/contas/${numero}/milhas/resgates`, {
    params: page,
    signal,
  })
  return data
}

/** Spends miles only: the balance in reais never changes. */
export async function redeemPackage(
  numero: number,
  pacote: string,
  idempotencyKey: string,
): Promise<MilesEntry> {
  const { data } = await api.post<MilesEntry>(
    `/contas/${numero}/milhas/resgates`,
    { pacote },
    idempotent(idempotencyKey),
  )
  return data
}
