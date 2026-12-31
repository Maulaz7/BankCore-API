import { useCallback, useEffect, useState } from 'react'
import { toApiError, type ApiError } from '@/services/apiError'

type Query<T> = (signal: AbortSignal) => Promise<T>

type QueryState<T> =
  /** `previous` is the last loaded data, which may belong to another query. */
  | { status: 'loading'; previous?: T }
  | { status: 'success'; data: T }
  | { status: 'error'; error: ApiError }

/** Keeps the last loaded data on screen while a reload is running. */
export function latestData<T>(state: QueryState<T>): T | undefined {
  if (state.status === 'success') return state.data
  return state.status === 'loading' ? state.previous : undefined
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
    const settle = (state: QueryState<T>) => {
      if (!controller.signal.aborted) setSettled({ query, attempt, state })
    }

    query(controller.signal).then(
      (data) => settle({ status: 'success', data }),
      (error: unknown) => settle({ status: 'error', error: toApiError(error) }),
    )
    return () => controller.abort()
  }, [query, attempt])

  const reload = useCallback(() => setAttempt((current) => current + 1), [])

  // A result from a previous query or attempt never reaches the screen
  const isCurrent = settled?.query === query && settled.attempt === attempt
  const previous = settled?.state.status === 'success' ? settled.state.data : undefined
  const state: QueryState<T> = isCurrent ? settled.state : { status: 'loading', previous }

  return { ...state, reload }
}
