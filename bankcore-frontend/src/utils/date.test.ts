import { expect, it } from 'vitest'
import { formatDateTime, formatMonth } from './date'

it('converts to the requested time zone', () => {
  expect(formatDateTime('2026-01-01T01:30:00Z', 'America/Sao_Paulo')).toBe('31/12/2025, 22:30')
})

it('names a month', () => {
  expect(formatMonth('2026-01', 'short')).toBe('jan')
  expect(formatMonth('2026-12', 'long')).toBe('dezembro')
  expect(formatMonth('2026-03', 'full')).toBe('março de 2026')
})
