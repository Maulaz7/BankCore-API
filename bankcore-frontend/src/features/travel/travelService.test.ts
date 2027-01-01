import { beforeEach, expect, it, vi } from 'vitest'
import { demoEntries, travelPackages } from './travelData'
import { getMilesSummary, listMiles, listRewards, redeemPackage } from './travelService'

beforeEach(() => sessionStorage.clear())

it('adds up the balance and the miles of each period', async () => {
  expect(await getMilesSummary(1001, 30)).toEqual({ balance: 96_500, earned: 8_600, redeemed: 0 })
  expect(await getMilesSummary(1001, 90)).toEqual({
    balance: 96_500,
    earned: 28_500,
    redeemed: 70_000,
  })
  expect(await getMilesSummary(1001, 365)).toEqual({
    balance: 96_500,
    earned: 166_500,
    redeemed: 70_000,
  })
})

it('starts the history in order and without a negative balance', () => {
  const ages = demoEntries.map(({ daysAgo }) => daysAgo)
  expect(ages).toEqual(ages.toSorted((a, b) => a - b))

  let balance = 0
  for (const { miles, reward } of demoEntries.toReversed()) {
    balance += reward ? -miles : miles
    expect(balance).toBeGreaterThanOrEqual(0)
  }
})

it('spends the miles and registers the redemption', async () => {
  const reward = await redeemPackage(1001, 'paris', 'abc123-key')
  expect(reward).toMatchObject({
    description: 'Resgate: Paris, França',
    miles: 78_000,
    reward: { slug: 'paris', code: 'DEMO-ABC123' },
  })
  expect((await getMilesSummary(1001, 30)).balance).toBe(18_500)
  expect((await listMiles(1001, { pagina: 0, tamanho: 1 })).itens).toEqual([reward])
  expect((await listRewards(1001)).map((item) => item.reward.slug)).toEqual(['paris', 'roma'])
})

it('does not spend twice when the key repeats', async () => {
  const first = await redeemPackage(1001, 'nova-york', 'same')
  expect(await redeemPackage(1001, 'nova-york', 'same')).toEqual(first)
  expect((await getMilesSummary(1001, 30)).balance).toBe(32_500)
})

it('refuses without enough miles or for an unknown package', async () => {
  await expect(redeemPackage(1001, 'dubai', 'a')).rejects.toMatchObject({
    code: 'MILHAS_INSUFICIENTES',
    message: 'Milhas insuficientes: faltam 13.500 milhas.',
  })
  await expect(redeemPackage(1001, 'marte', 'b')).rejects.toMatchObject({
    code: 'PACOTE_NAO_ENCONTRADO',
  })
  expect((await getMilesSummary(1001, 30)).balance).toBe(96_500)
})

it('keeps the miles of each account apart', async () => {
  await redeemPackage(1002, 'londres', 'a')
  expect((await getMilesSummary(1002, 30)).balance).toBe(3_000)
  expect((await getMilesSummary(1001, 30)).balance).toBe(96_500)
})

it('starts over when the saved data is damaged', async () => {
  sessionStorage.setItem('bankcore:travel:1001', '{broken')
  expect((await getMilesSummary(1001, 30)).balance).toBe(96_500)
})

it('works when the browser blocks the storage', async () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError')
  }
  const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
  const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
  await redeemPackage(7777, 'londres', 'a')
  expect((await getMilesSummary(7777, 30)).balance).toBe(3_000)
  get.mockRestore()
  set.mockRestore()
})

it('has both photo sizes and the credit of every destination', () => {
  const files = Object.keys(import.meta.glob('./images/*.webp'))
  expect(files).toHaveLength(travelPackages.length * 2)
  for (const { slug, photo } of travelPackages) {
    expect(files).toContain(`./images/${slug}-640.webp`)
    expect(files).toContain(`./images/${slug}-1280.webp`)
    expect(photo.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//)
  }
})
