import { useCallback } from 'react'
import { useQuery } from '@/hooks/useQuery'
import { getAccount } from './accountService'

export function useAccount(numero: number) {
  return useQuery(useCallback((signal) => getAccount(numero, signal), [numero]))
}
