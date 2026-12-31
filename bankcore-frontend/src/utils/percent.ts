const percentFormat = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

/** 1.5 becomes "+1,50%". */
export function formatPercent(value: number): string {
  return `${percentFormat.format(value)}%`
}
