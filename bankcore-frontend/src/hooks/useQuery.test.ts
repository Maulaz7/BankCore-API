import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useQuery } from './useQuery'

it('ignores a slow response after the query changes', async () => {
  let resolveFirst: (value: string) => void = () => {}
  const first = () => new Promise<string>((resolve) => (resolveFirst = resolve))
  const second = () => Promise.resolve('second')

  const { result, rerender } = renderHook(({ query }) => useQuery(query), {
    initialProps: { query: first as () => Promise<string> },
  })
  rerender({ query: second })
  await waitFor(() => expect(result.current).toMatchObject({ status: 'success', data: 'second' }))

  await act(async () => resolveFirst('first'))
  expect(result.current).toMatchObject({ status: 'success', data: 'second' })
})

it('goes back to loading on reload', async () => {
  const query = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce('ok')
  const { result } = renderHook(() => useQuery(query))
  await waitFor(() => expect(result.current.status).toBe('error'))

  act(() => result.current.reload())
  expect(result.current.status).toBe('loading')
  await waitFor(() => expect(result.current).toMatchObject({ status: 'success', data: 'ok' }))
})
