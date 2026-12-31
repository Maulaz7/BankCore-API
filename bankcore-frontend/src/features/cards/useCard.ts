import { useCallback } from 'react'
import { useQuery } from '@/hooks/useQuery'
import { getCard, listCardEntries } from './cardService'

export function useCard(numero: number) {
  return useQuery(useCallback((signal) => getCard(numero, signal), [numero]))
}

export function useCardEntries(numero: number, pagina: number, tamanho: number) {
  return useQuery(
    useCallback(
      (signal) => listCardEntries(numero, { pagina, tamanho }, signal),
      [numero, pagina, tamanho],
    ),
  )
}
