import { useCallback } from 'react'
import { useQuery } from '@/hooks/useQuery'
import { getMilesSummary, getPackagePrices, listMiles, listRewards } from './travelService'

/** Prices and balance together: neither is useful without the other. */
export function useCatalog(account: number) {
  return useQuery(
    useCallback(
      async (signal) => {
        const [prices, { saldo }] = await Promise.all([
          getPackagePrices(signal),
          getMilesSummary(account, 30, signal),
        ])
        return { prices, balance: saldo }
      },
      [account],
    ),
  )
}

export function useMilesSummary(account: number, days: number) {
  return useQuery(
    useCallback((signal) => getMilesSummary(account, days, signal), [account, days]),
  )
}

export function useMilesHistory(account: number, pagina: number, tamanho: number) {
  return useQuery(
    useCallback(
      (signal) => listMiles(account, { pagina, tamanho }, signal),
      [account, pagina, tamanho],
    ),
  )
}

export function useRewards(account: number, pagina: number, tamanho: number) {
  return useQuery(
    useCallback(
      (signal) => listRewards(account, { pagina, tamanho }, signal),
      [account, pagina, tamanho],
    ),
  )
}
