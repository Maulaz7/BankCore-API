import { describe, expect, it } from 'vitest'
import { centsToDecimal, decimalToCents, formatCurrency } from './money'

describe('decimalToCents', () => {
  it.each([
    ['1500.00', 150000],
    ['1500', 150000],
    ['0.1', 10],
    ['1.15', 115],
    ['-20.05', -2005],
    ['0.00', 0],
  ])('converts %s', (value, cents) => {
    expect(decimalToCents(value)).toBe(cents)
  })

  it.each(['', 'abc', '1,50', '1.005', '1e3', '.5', '99999999999999999.00'])(
    'rejects "%s"',
    (value) => {
      expect(() => decimalToCents(value)).toThrow(RangeError)
    },
  )
})

describe('centsToDecimal', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [115, '1.15'],
    [-2005, '-20.05'],
  ])('converts %i', (cents, value) => {
    expect(centsToDecimal(cents)).toBe(value)
  })

  it('rejects fractions of a cent', () => {
    expect(() => centsToDecimal(1.5)).toThrow(RangeError)
  })
})

describe('formatCurrency', () => {
  // Intl separates the symbol with a non-breaking space
  it.each([
    ['1500.00', 'R$\u00a01.500,00'],
    ['0.05', 'R$\u00a00,05'],
    ['-20.5', '-R$\u00a020,50'],
  ])('formats %s', (value, formatted) => {
    expect(formatCurrency(value)).toBe(formatted)
  })
})
