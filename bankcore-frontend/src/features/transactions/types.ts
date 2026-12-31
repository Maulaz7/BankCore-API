export type TransactionType =
  | 'DEPOSITO'
  | 'SAQUE'
  | 'TRANSFERENCIA_ENVIADA'
  | 'TRANSFERENCIA_RECEBIDA'
  | 'PAGAMENTO_FATURA'

/** Field names follow the Java domain (Movimentacao). */
export type Transaction = {
  id: string
  tipo: TransactionType
  descricao: string
  /** Always positive, as a decimal string. The direction comes from `tipo`. */
  valor: string
  /** ISO 8601 with offset. */
  data: string
}

export type TransactionFilters = {
  /** Zero-based. */
  pagina?: number
  tamanho?: number
  tipo?: TransactionType
}
