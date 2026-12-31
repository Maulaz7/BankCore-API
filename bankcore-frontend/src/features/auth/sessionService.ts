import { api, SESSION_URL } from '@/services/api'
import type { Credentials, Session } from './types'

/** Rejects with status 401 when nobody is signed in. */
export async function getSession(signal?: AbortSignal): Promise<Session> {
  const { data } = await api.get<Session>(SESSION_URL, { signal })
  return data
}

export async function createSession(credentials: Credentials): Promise<Session> {
  const { data } = await api.post<Session>(SESSION_URL, credentials)
  return data
}

export async function deleteSession(): Promise<void> {
  await api.delete(SESSION_URL)
}
