/** Field names follow the Java domain (bolsa). Companies and prices are made up. */
export type Stock = {
  codigo: string
  nome: string
  setor: string
  /** Decimal string. */
  preco: string
  /** Percentage since midnight, such as "-1.25". */
  variacao: string
  favorita: boolean
}

export type Quotes = {
  /** ISO 8601. */
  atualizadoEm: string
  acoes: Stock[]
}

export type StockPeriod = 'DIA' | 'SEMANA' | 'MES' | 'ANO'

export type PricePoint = {
  /** ISO 8601. */
  data: string
  preco: string
}

export type StockHistory = {
  codigo: string
  periodo: StockPeriod
  /** Oldest first, ending now. */
  pontos: PricePoint[]
}
