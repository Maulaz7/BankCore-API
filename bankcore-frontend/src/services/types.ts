export type Page<T> = {
  itens: T[]
  /** Zero-based. */
  pagina: number
  tamanho: number
  total: number
}

/** Error body returned by the API. */
export type ApiErrorBody = {
  codigo: string
  mensagem: string
}
