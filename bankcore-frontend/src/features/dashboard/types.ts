export type MonthSummary = {
  /** Such as "2026-12". */
  mes: string
  /** Decimal strings, never negative. */
  entradas: string
  saidas: string
}

/** Twelve months, oldest first. The last one is the current month. */
export type AccountSummary = {
  meses: MonthSummary[]
}
