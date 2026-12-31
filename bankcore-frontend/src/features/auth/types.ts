import type { AccountHolder } from '@/features/accounts/types'

/** The signed-in customer. */
export type Session = AccountHolder

export type Credentials = {
  numero: number
  senha: string
}
