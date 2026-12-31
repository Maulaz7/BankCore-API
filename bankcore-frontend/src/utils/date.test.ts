import { expect, it } from 'vitest'
import { formatDateTime } from './date'

it('converts to the requested time zone', () => {
  expect(formatDateTime('2026-01-01T01:30:00Z', 'America/Sao_Paulo')).toBe('31/12/2025, 22:30')
})
