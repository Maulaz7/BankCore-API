import { useCallback } from 'react'
import { useQuery } from '@/hooks/useQuery'
import { getQuotes, getStockHistory } from './stockService'
import type { StockPeriod } from './types'

export function useQuotes() {
  return useQuery(getQuotes)
}

export function useStockHistory(codigo: string, periodo: StockPeriod) {
  return useQuery(
    useCallback((signal) => getStockHistory(codigo, periodo, signal), [codigo, periodo]),
  )
}
