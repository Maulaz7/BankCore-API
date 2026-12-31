import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useToast } from '@/components/ui/Toast/toastContext'
import { onSessionExpired } from '@/services/api'
import { toApiError } from '@/services/apiError'
import { SessionContext, type SessionState } from './sessionContext'
import { createSession, deleteSession, getSession } from './sessionService'
import type { Credentials } from './types'

export function SessionProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [state, setState] = useState<SessionState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  // Only the API can tell whether the cookie is still valid
  useEffect(() => {
    const controller = new AbortController()
    getSession(controller.signal).then(
      (session) => {
        if (!controller.signal.aborted) setState({ status: 'authenticated', session })
      },
      (reason: unknown) => {
        if (controller.signal.aborted) return
        const error = toApiError(reason)
        setState(error.status === 401 ? { status: 'anonymous' } : { status: 'error', error })
      },
    )
    return () => controller.abort()
  }, [attempt])

  useEffect(
    () =>
      onSessionExpired(() =>
        setState((current) =>
          current.status === 'authenticated'
            ? { status: 'anonymous', reason: 'expired' }
            : current,
        ),
      ),
    [],
  )

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }, [])

  const signIn = useCallback(async (credentials: Credentials) => {
    const session = await createSession(credentials)
    setState({ status: 'authenticated', session })
  }, [])

  const signOut = useCallback(async () => {
    try {
      await deleteSession()
    } catch (reason) {
      // 401: it had already ended. Otherwise the cookie is still valid, so do not pretend
      if (toApiError(reason).status !== 401) {
        toast.error('Não foi possível sair. Verifique sua conexão e tente novamente.')
        return
      }
    }
    // Notices can mention amounts and names
    toast.clear()
    setState({ status: 'anonymous', reason: 'signed-out' })
  }, [toast])

  const value = useMemo(
    () => ({ state, signIn, signOut, retry }),
    [state, signIn, signOut, retry],
  )
  return <SessionContext value={value}>{children}</SessionContext>
}
