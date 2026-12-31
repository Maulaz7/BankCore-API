import { fireEvent, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAutoRefresh } from './useAutoRefresh'

const MINUTE = 60_000

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('stops after five idle minutes, so the session can expire', () => {
  const refresh = vi.fn()
  const { unmount } = renderHook(() => useAutoRefresh(refresh))

  vi.advanceTimersByTime(5 * MINUTE)
  expect(refresh).toHaveBeenCalledTimes(10)
  vi.advanceTimersByTime(20 * MINUTE)
  expect(refresh).toHaveBeenCalledTimes(10)

  fireEvent.keyDown(window)
  vi.advanceTimersByTime(MINUTE)
  expect(refresh).toHaveBeenCalledTimes(12)

  unmount()
  vi.advanceTimersByTime(MINUTE)
  expect(refresh).toHaveBeenCalledTimes(12)
})

it('waits while the page is hidden', () => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  const refresh = vi.fn()
  renderHook(() => useAutoRefresh(refresh))
  vi.advanceTimersByTime(MINUTE)
  expect(refresh).not.toHaveBeenCalled()
})
