import { useCurrentSession } from './sessionContext'

export function useCurrentAccountNumber(): number {
  return useCurrentSession().numero
}
