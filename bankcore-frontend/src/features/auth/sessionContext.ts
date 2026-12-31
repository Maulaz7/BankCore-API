import { createContext, use } from 'react'
import type { ApiError } from '@/services/apiError'
import type { Credentials, Session } from './types'

export type SessionState =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'anonymous'; reason?: 'expired' | 'signed-out' }
  | { status: 'authenticated'; session: Session }

export type SessionApi = {
  state: SessionState
  /** Rejects with ApiError when the credentials are refused. */
  signIn: (credentials: Credentials) => Promise<void>
  signOut: () => Promise<void>
  /** Checks the session again after an error. */
  retry: () => void
}

export const SessionContext = createContext<SessionApi | null>(null)

export function useSession(): SessionApi {
  const session = use(SessionContext)
  if (!session) throw new Error('useSession must be used inside SessionProvider')
  return session
}

/** The signed-in customer. Only for screens inside RequireSession. */
export function useCurrentSession(): Session {
  const { state } = useSession()
  if (state.status !== 'authenticated') {
    throw new Error('useCurrentSession must be used inside RequireSession')
  }
  return state.session
}
