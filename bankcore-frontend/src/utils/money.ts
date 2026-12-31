/*
 * Amounts travel as decimal strings ("1500.00") and are never parsed as floats.
 * When arithmetic is needed, use whole cents.
 */
const DECIMAL = /^(-?)(\d+)(?:\.(\d{1,2}))?$/

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function decimalToCents(value: string): number {
  const match = DECIMAL.exec(value)
  if (!match) throw new RangeError(`Invalid decimal amount: "${value}"`)

  const [, sign, units, fraction = ''] = match
  const cents = Number(units + fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents)) throw new RangeError(`Amount out of range: "${value}"`)

  return sign && cents !== 0 ? -cents : cents
}

export function centsToDecimal(cents: number): string {
  if (!Number.isSafeInteger(cents)) throw new RangeError(`Invalid cents: ${cents}`)

  const digits = String(Math.abs(cents)).padStart(3, '0')
  return `${cents < 0 ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}`
}

/** "1500.00" becomes "R$ 1.500,00". */
export function formatCurrency(value: string): string {
  return brl.format(decimalToCents(value) / 100)
}
