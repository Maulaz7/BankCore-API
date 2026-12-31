import { useStoredFlag } from '@/hooks/useStoredFlag'

/** The user's choice to hide the balance, shared by every screen that shows it. */
export function useBalanceHidden() {
  return useStoredFlag('bankcore:balance-hidden')
}
