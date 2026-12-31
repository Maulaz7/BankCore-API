import { api } from '@/services/api'
import type { PricePoint, Quotes, StockHistory, StockPeriod } from './types'

export async function getQuotes(signal?: AbortSignal): Promise<Quotes> {
  const { data } = await api.get<Quotes>('/bolsa/acoes', { signal })
  return data
}

export async function getStockHistory(
  codigo: string,
  periodo: StockPeriod,
  signal?: AbortSignal,
): Promise<StockHistory> {
  const { data } = await api.get<{ pontos: PricePoint[] }>(`/bolsa/acoes/${codigo}/historico`, {
    params: { periodo },
    signal,
  })
  return { codigo, periodo, pontos: data.pontos }
}

export async function setFavorite(codigo: string, favorite: boolean): Promise<void> {
  const url = `/bolsa/favoritas/${codigo}`
  await (favorite ? api.put(url) : api.delete(url))
}
