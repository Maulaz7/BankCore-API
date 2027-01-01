import { demoEntries, welcomeEntries } from './travelData'
import type { MilesEntry } from './types'

/** The account with a year of history. */
const DEMO_ACCOUNT = 1001
const DAY = 24 * 60 * 60 * 1000

/** Used only when the browser blocks the storage. */
const unsaved = new Map<number, MilesEntry[]>()

const keyOf = (account: number) => `bankcore:travel:${account}`

/**
 * Miles of the account, newest first. The API has no miles yet, so they live in
 * this tab: they survive a reload and start over when it closes.
 */
export function loadEntries(account: number): MilesEntry[] {
  const existing = readStorage(account) ?? unsaved.get(account)
  if (existing) return existing

  const now = Date.now()
  const seed = account === DEMO_ACCOUNT ? demoEntries : welcomeEntries
  const entries = seed.map(({ daysAgo, ...entry }, index) => ({
    ...entry,
    id: `demo-${index}`,
    date: new Date(now - daysAgo * DAY).toISOString(),
  }))
  saveEntries(account, entries)
  return entries
}

export function saveEntries(account: number, entries: MilesEntry[]) {
  try {
    sessionStorage.setItem(keyOf(account), JSON.stringify(entries))
    unsaved.delete(account)
  } catch {
    unsaved.set(account, entries)
  }
}

function readStorage(account: number): MilesEntry[] | undefined {
  try {
    const entries: unknown = JSON.parse(sessionStorage.getItem(keyOf(account)) ?? 'null')
    return Array.isArray(entries) ? entries : undefined
  } catch {
    return undefined
  }
}
