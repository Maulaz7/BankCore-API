export type TransferRequest = {
  contaOrigem: number
  contaDestino: number
  /** Decimal string, such as "300.00". */
  valor: string
}
