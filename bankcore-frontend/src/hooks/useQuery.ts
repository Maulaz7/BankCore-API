import { useCallback, useEffect, useState } from 'react'
import { toApiError, type ApiError } from '@/services/apiError'

type Query<T> = (signal: AbortSignal) => Promise<T>

type QueryState<T> =
  /** `previous` is the last loaded data, which may belong to another query. */
  | { status: 'loading'; previous?: T }
  | { status: 'success'; data: T }
  /** `previous` as above, for screens that prefer old data to none. */
  | { status: 'error'; error: ApiError; previous?: T }

/** Keeps the last loaded data on screen while a reload is running. */
export function latestData<T>(state: QueryState<T>): T | undefined {
  if (state.status === 'success') return state.data
  return state.status === 'loading' ? state.previous : undefined
}

function loadedData<T>(state?: QueryState<T>): T | undefined {
  return state?.status === 'success' ? state.data : state?.previous
}

type Settled<T> = {
  query: Query<T>
  attempt: number
  state: QueryState<T>
}

/**
 * Loads data when the component mounts and whenever `query` changes.
 * Wrap `query` in useCallback: a new function means a new request.
 */
export function useQuery<T>(query: Query<T>): QueryState<T> & { reload: () => void } {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T>>()

  useEffect(() => {
    const controller = new AbortController()
    const settle = (toState: (previous?: T) => QueryState<T>) => {
      if (controller.signal.aborted) return
      setSettled((current) => ({ query, attempt, state: toState(loadedData(current?.state)) }))
    }

    query(controller.signal).then(
      (data) => settle(() => ({ status: 'success', data })),
      (error: unknown) =>
        settle((previous) => ({ status: 'error', error: toApiError(error), previous })),
    )
    return () => controller.abort()
  }, [query, attempt])

  const reload = useCallback(() => setAttempt((current) => current + 1), [])

  // A result from a previous query or attempt never reaches the screen
  const isCurrent = settled?.query === query && settled.attempt === attempt
  const state: QueryState<T> = isCurrent
    ? settled.state
    : { status: 'loading', previous: loadedData(settled?.state) }

  return { ...state, reload }
}
