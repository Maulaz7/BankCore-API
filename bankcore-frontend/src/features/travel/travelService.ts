import { ApiError } from '@/services/apiError'
import type { Page } from '@/services/types'
import { formatMiles } from '@/utils/miles'
import { findPackage } from './travelData'
import { loadEntries, saveEntries } from './travelStore'
import type { MilesEntry, MilesSummary, Reward } from './types'

/*
 * Runs in the browser: the API has no miles program. The functions are async and
 * reject with ApiError, like every other service, so an API can replace them.
 */

const DAY = 24 * 60 * 60 * 1000

export async function getMilesSummary(account: number, days: number): Promise<MilesSummary> {
  const entries = loadEntries(account)
  const since = Date.now() - days * DAY
  const recent = entries.filter(({ date }) => Date.parse(date) >= since)
  return {
    balance: balanceOf(entries),
    earned: sum(recent.filter(({ reward }) => !reward)),
    redeemed: sum(recent.filter(({ reward }) => reward)),
  }
}

export async function listMiles(
  account: number,
  { pagina, tamanho }: { pagina: number; tamanho: number },
): Promise<Page<MilesEntry>> {
  const entries = loadEntries(account)
  const start = pagina * tamanho
  return { itens: entries.slice(start, start + tamanho), pagina, tamanho, total: entries.length }
}

export async function listRewards(account: number): Promise<Reward[]> {
  return loadEntries(account).filter((entry): entry is Reward => entry.reward !== undefined)
}

/** Repeating the key returns the first redemption instead of spending the miles again. */
export async function redeemPackage(account: number, slug: string, key: string): Promise<Reward> {
  const entries = loadEntries(account)
  const previous = entries.find(({ id }) => id === key)
  if (previous) return previous as Reward

  const chosen = findPackage(slug)
  if (!chosen) {
    throw new ApiError('Este pacote não existe.', { code: 'PACOTE_NAO_ENCONTRADO' })
  }
  // The screen can be out of date, so the balance is checked again
  const missing = chosen.miles - balanceOf(entries)
  if (missing > 0) {
    throw new ApiError(`Milhas insuficientes: faltam ${formatMiles(missing)}.`, {
      code: 'MILHAS_INSUFICIENTES',
    })
  }

  const reward: Reward = {
    id: key,
    description: `Resgate: ${chosen.city}, ${chosen.country}`,
    miles: chosen.miles,
    date: new Date().toISOString(),
    reward: { slug, code: `DEMO-${key.slice(0, 6).toUpperCase()}` },
  }
  saveEntries(account, [reward, ...entries])
  return reward
}

function balanceOf(entries: MilesEntry[]): number {
  return entries.reduce((total, { miles, reward }) => total + (reward ? -miles : miles), 0)
}

function sum(entries: MilesEntry[]): number {
  return entries.reduce((total, { miles }) => total + miles, 0)
}
