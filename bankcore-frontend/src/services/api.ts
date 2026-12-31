import axios, { isAxiosError, isCancel } from 'axios'
import { isDemo } from '@/config/demo'
import { toApiError } from './apiError'

export const SESSION_URL = '/sessao'

/*
 * The session is an HttpOnly cookie managed by the API: nothing here can read it.
 * The browser sends it because the API is served from the same origin.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 15_000,
})

const sessionExpiredListeners = new Set<() => void>()

/** Runs `listener` when the API stops accepting the session. Returns the unsubscribe function. */
export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener)
  return () => sessionExpiredListeners.delete(listener)
}

api.interceptors.response.use(undefined, (error: unknown) => {
  // Cancelled requests are not failures: callers ignore them
  if (isCancel(error)) return Promise.reject(error)

  const apiError = toApiError(error)
  // On the session endpoint, 401 means wrong password or not signed in yet
  const isSessionRequest = isAxiosError(error) && error.config?.url === SESSION_URL
  if (apiError.status === 401 && !isSessionRequest) {
    sessionExpiredListeners.forEach((listener) => listener())
  }
  return Promise.reject(apiError)
})

// Vite replaces the condition at build time, so normal production bundles drop the mocks
if ((import.meta.env.DEV || isDemo) && import.meta.env.VITE_USE_MOCKS === 'true') {
  const mock = import('./mock/mockAdapter').then(({ createMockAdapter }) =>
    createMockAdapter({ storage: sessionStorage }),
  )
  api.defaults.adapter = async (config) => (await mock)(config)
}
