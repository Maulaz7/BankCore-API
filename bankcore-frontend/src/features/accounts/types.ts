/** Field names follow the Java domain (ContaBancaria). */
export type Account = {
  numero: number
  titular: string
  /** Decimal string, such as "1500.00". */
  saldo: string
}

/** What a customer may see about someone else's account. */
export type AccountHolder = Pick<Account, 'numero' | 'titular'>
