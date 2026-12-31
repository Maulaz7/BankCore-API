import { useCallback } from 'react'
import { useQuery } from '@/hooks/useQuery'
import { getSummary } from './summaryService'

export function useSummary(numero: number) {
  return useQuery(useCallback((signal) => getSummary(numero, signal), [numero]))
}
