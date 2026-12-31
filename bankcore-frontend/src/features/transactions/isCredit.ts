import type { TransactionType } from './types'

/** Whether the transaction adds money to the account. */
export function isCredit(tipo: TransactionType): boolean {
  return tipo === 'DEPOSITO' || tipo === 'TRANSFERENCIA_RECEBIDA'
}
