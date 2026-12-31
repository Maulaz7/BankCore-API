import { act, render, renderHook, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui/Toast/ToastProvider'
import { ApiError } from '@/services/apiError'
import { useOperation } from './useOperation'

type Run = (args: string, key: string) => Promise<string>

const unknownOutcome = new ApiError('Sem confirmação', { code: 'TIMEOUT', outcomeUnknown: true })
const refused = new ApiError('Recusada', { code: 'SALDO_INSUFICIENTE', status: 422 })

const setup = (run: Run) => renderHook(() => useOperation(run), { wrapper: ToastProvider })
const keysOf = (run: ReturnType<typeof vi.fn<Run>>) => run.mock.calls.map(([, key]) => key)

it('reuses the key only when the same data is retried after an unknown outcome', async () => {
  const run = vi.fn<Run>().mockRejectedValue(unknownOutcome)
  const { result } = setup(run)

  await act(() => result.current.submit('100.00', vi.fn()))
  await act(() => result.current.submit('100.00', vi.fn()))
  await act(() => result.current.submit('200.00', vi.fn()))

  const [first, retry, changed] = keysOf(run)
  expect(retry).toBe(first)
  expect(changed).not.toBe(first)
})

it('uses a new key after a refusal and after a success', async () => {
  const run = vi.fn<Run>().mockRejectedValueOnce(refused).mockResolvedValue('ok')
  const { result } = setup(run)

  for (let i = 0; i < 3; i++) await act(() => result.current.submit('100.00', vi.fn()))

  expect(new Set(keysOf(run)).size).toBe(3)
})

it('sends a double click once', async () => {
  const run = vi.fn<Run>().mockResolvedValue('ok')
  const onSuccess = vi.fn()
  const { result } = setup(run)

  await act(async () => {
    await Promise.all([
      result.current.submit('100.00', onSuccess),
      result.current.submit('100.00', onSuccess),
    ])
  })

  expect(run).toHaveBeenCalledTimes(1)
  expect(onSuccess).toHaveBeenCalledTimes(1)
})

it('reports a failure in a toast when the screen is gone', async () => {
  let fail: (reason: Error) => void = () => {}
  const run: Run = () => new Promise((_, reject) => (fail = reject))
  function Screen() {
    const { submit } = useOperation(run)
    return <button onClick={() => submit('100.00', vi.fn())}>Enviar</button>
  }

  const { rerender } = render(<Screen />, { wrapper: ToastProvider })
  act(() => screen.getByRole('button', { name: 'Enviar' }).click())
  rerender(<p>Outra tela</p>)
  await act(async () => fail(refused))

  expect(screen.getByRole('status')).toHaveTextContent('Recusada')
})
