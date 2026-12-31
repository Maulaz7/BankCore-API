import { expect, it } from 'vitest'
import { formatPercent } from './percent'

it.each([
  [1.5, '+1,50%'],
  [-0.456, '-0,46%'],
  [0, '0,00%'],
  [-0.001, '0,00%'],
])('formats %d', (value, formatted) => {
  expect(formatPercent(value)).toBe(formatted)
})
