import { useCallback } from 'react'
import { useQuery } from '@/hooks/useQuery'
import { getMilesSummary, listMiles, listRewards } from './travelService'

export function useMilesSummary(account: number, days: number) {
  return useQuery(useCallback(() => getMilesSummary(account, days), [account, days]))
}

export function useMilesHistory(account: number, pagina: number, tamanho: number) {
  return useQuery(
    useCallback(() => listMiles(account, { pagina, tamanho }), [account, pagina, tamanho]),
  )
}

export function useRewards(account: number) {
  return useQuery(useCallback(() => listRewards(account), [account]))
}
