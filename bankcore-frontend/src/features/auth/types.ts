import type { AccountHolder } from '@/features/accounts/types'

/** The signed-in customer. */
export type Session = AccountHolder

export type NewAccount = {
  titular: string
  senha: string
}

export type PasswordChange = {
  senhaAtual: string
  novaSenha: string
}

export type Credentials = {
  numero: number
  senha: string
}
