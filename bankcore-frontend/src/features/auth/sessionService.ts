import { api, SESSION_URL } from '@/services/api'
import type { Credentials, PasswordChange, Session } from './types'

/** Rejects with status 401 when nobody is signed in. */
export async function getSession(signal?: AbortSignal): Promise<Session> {
  const { data } = await api.get<Session>(SESSION_URL, { signal })
  return data
}

export async function createSession(credentials: Credentials): Promise<Session> {
  const { data } = await api.post<Session>(SESSION_URL, credentials)
  return data
}

/** Ends every other session of the account. This one stays open. */
export async function changePassword(change: PasswordChange): Promise<void> {
  await api.put(`${SESSION_URL}/senha`, change)
}

export async function deleteSession(): Promise<void> {
  await api.delete(SESSION_URL)
}
