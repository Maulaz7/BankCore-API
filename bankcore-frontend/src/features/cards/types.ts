/** Field names follow the Java domain (Cartao). Amounts are decimal strings. */
export type CreditCard = {
  ultimosDigitos: string
  /** Such as "12/31". */
  validade: string
  limite: string
  /** What is left to pay. */
  fatura: string
  disponivel: string
  bloqueado: boolean
}

export type CardEntry = {
  id: string
  tipo: 'COMPRA' | 'PAGAMENTO'
  descricao: string
  /** Always positive. */
  valor: string
  /** ISO 8601 with offset. */
  data: string
}

/** Answer to a purchase. */
export type PurchaseReceipt = CardEntry & {
  /** Earned in BankCore Travel. */
  milhas: number
}

export type Purchase = {
  estabelecimento: string
  valor: string
}
