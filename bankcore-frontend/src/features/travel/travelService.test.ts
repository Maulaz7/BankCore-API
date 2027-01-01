import { beforeEach, expect, it } from 'vitest'
import { purchase, requestCard } from '@/features/cards/cardService'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { travelPackages } from './travelData'
import {
  getMilesSummary,
  getPackagePrices,
  listMiles,
  listRewards,
  redeemPackage,
} from './travelService'

const firstPage = { pagina: 0, tamanho: 20 }

beforeEach(() => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
})

it('has a price for every package of the catalog', async () => {
  const prices = await getPackagePrices()
  expect(Object.keys(prices).sort()).toEqual(travelPackages.map(({ slug }) => slug).sort())
})

it('simulates a year of history that never goes below zero', async () => {
  expect(await getMilesSummary(1001, 30)).toEqual({
    saldo: 101_220,
    acumuladas: 13_320,
    utilizadas: 0,
  })
  expect(await getMilesSummary(1001, 90)).toMatchObject({ acumuladas: 33_220, utilizadas: 70_000 })
  expect(await getMilesSummary(1001, 365)).toMatchObject({ acumuladas: 171_220 })

  const { itens } = await listMiles(1001, firstPage)
  const dates = itens.map(({ data }) => data)
  expect(dates).toEqual(dates.toSorted().toReversed())
  let balance = 0
  for (const { tipo, milhas } of itens.toReversed()) {
    balance += tipo === 'RESGATE' ? -milhas : milhas
    expect(balance).toBeGreaterThanOrEqual(0)
  }
})

it('follows the rules of the API in the simulation', async () => {
  const reward = await redeemPackage(1001, 'paris', 'a')
  expect(reward).toMatchObject({
    tipo: 'RESGATE',
    descricao: 'Resgate: Paris, França',
    milhas: 78_000,
    pacote: 'paris',
    codigo: expect.stringMatching(/^DEMO-[0-9A-F]{6}$/),
  })
  expect(await redeemPackage(1001, 'paris', 'a')).toEqual(reward)
  expect((await getMilesSummary(1001, 30)).saldo).toBe(23_220)
  expect((await listRewards(1001, firstPage)).itens.map(({ pacote }) => pacote)).toEqual([
    'paris',
    'roma',
  ])

  await expect(redeemPackage(1001, 'roma', 'b')).rejects.toMatchObject({
    code: 'MILHAS_INSUFICIENTES',
  })
  await expect(redeemPackage(1001, 'marte', 'c')).rejects.toMatchObject({
    code: 'PACOTE_NAO_ENCONTRADO',
  })
  await expect(getMilesSummary(1002, 30)).rejects.toMatchObject({ code: 'ACESSO_NEGADO' })
})

it('starts with the welcome bonus and earns miles with the card', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1002 })
  await requestCard(1002)
  const receipt = await purchase(1002, { estabelecimento: 'Padaria', valor: '27.95' }, 'a')
  expect(receipt.milhas).toBe(279)
  expect((await purchase(1002, { estabelecimento: 'Loja', valor: '0.09' }, 'b')).milhas).toBe(0)

  const { itens } = await listMiles(1002, firstPage)
  expect(itens.map(({ descricao, milhas }) => [descricao, milhas])).toEqual([
    ['Compra: Padaria', 279],
    ['Bônus de boas-vindas', 75_000],
  ])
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
