import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosAdapter } from 'axios'
import { Route, Routes } from 'react-router'
import { beforeEach, expect, it } from 'vitest'
import { paths } from '@/config/paths'
import { getAccount } from '@/features/accounts/accountService'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { renderPage } from '@/test/renderPage'
import { PackagePage } from './PackagePage'
import { RewardsPage } from './RewardsPage'
import { TravelPage } from './TravelPage'
import { getMilesSummary, listRewards, redeemPackage } from './travelService'

let mock: AxiosAdapter

beforeEach(() => {
  mock = createMockAdapter({ latency: 0, signedInAs: 1001 })
  api.defaults.adapter = mock
})

function renderTravel(url: string) {
  return renderPage(
    <Routes>
      <Route path={paths.travel} element={<TravelPage />} />
      <Route path={paths.travelPackage} element={<PackagePage />} />
      <Route path={paths.rewards} element={<RewardsPage />} />
    </Routes>,
    url,
  )
}

const offline: AxiosAdapter = (config) =>
  Promise.reject(new AxiosError('offline', AxiosError.ERR_NETWORK, config))

const totalOf = (name: string) => screen.getByText(name).nextElementSibling
const redeemButton = () => screen.getByRole('button', { name: 'Resgatar pacote' })
const confirmButton = () => screen.getByRole('button', { name: 'Confirmar resgate' })
const redemptions = async () =>
  (await listRewards(1001, { pagina: 0, tamanho: 10 })).itens.map(({ pacote }) => pacote)

it('shows the balance, the totals of the period and the catalog', async () => {
  renderTravel('/viagens')
  const member = within(screen.getByRole('region', { name: 'Saldo de milhas' }))
  expect(await member.findByText('101.220 milhas')).toBeInTheDocument()
  expect(await member.findByText('Suficiente para 5 destinos do catálogo.')).toBeInTheDocument()
  expect(totalOf('Milhas acumuladas')).toHaveTextContent('171.220 milhas')
  expect(totalOf('Milhas utilizadas')).toHaveTextContent('70.000 milhas')

  await userEvent.click(screen.getByRole('button', { name: '30 dias' }))
  await waitFor(() => expect(totalOf('Milhas acumuladas')).toHaveTextContent('13.320 milhas'))
  expect(totalOf('Milhas utilizadas')).toHaveTextContent('0 milhas')

  const catalog = within(screen.getByRole('region', { name: 'Destinos para resgatar' }))
  expect(catalog.getAllByRole('article')).toHaveLength(8)
  expect(catalog.getByText(/são fictícios/)).toBeInTheDocument()
  expect(catalog.getAllByText('Você tem milhas suficientes')).toHaveLength(5)
  expect(catalog.getByText('Faltam 8.780 milhas')).toBeInTheDocument()
  expect(catalog.getByRole('link', { name: 'Ver detalhes de Dubai' })).toHaveAttribute(
    'href',
    '/viagens/dubai',
  )
})

it('goes through the pages of the history', async () => {
  renderTravel('/viagens')
  const history = within(screen.getByRole('region', { name: 'Histórico de milhas' }))
  expect(await history.findByText('Compra: Livraria do Porto')).toBeInTheDocument()
  expect(history.getByText('+1.198 milhas')).toBeInTheDocument()
  expect(history.getByText('-70.000 milhas')).toBeInTheDocument()

  await userEvent.click(history.getByRole('button', { name: 'Próxima página' }))
  await userEvent.click(history.getByRole('button', { name: 'Próxima página' }))
  expect(await history.findByText('Bônus de boas-vindas')).toBeInTheDocument()
  expect(history.getByText('Página 3 de 3')).toBeInTheDocument()
})

it('redeems after the confirmation, without touching the balance in reais', async () => {
  const before = await getAccount(1001)
  const { router } = renderTravel('/viagens/paris')
  await screen.findByText('101.220 milhas')

  await userEvent.click(redeemButton())
  const dialog = within(screen.getByRole('dialog', { name: 'Confirmar resgate' }))
  expect(dialog.getByRole('group', { name: 'Confira os dados do resgate' })).toHaveFocus()
  expect(dialog.getByText('Paris, França')).toBeInTheDocument()
  expect(dialog.getByText('23.220 milhas')).toBeInTheDocument()

  await userEvent.click(dialog.getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await redemptions()).toEqual(['roma'])

  await userEvent.click(redeemButton())
  await userEvent.dblClick(confirmButton())
  expect(await screen.findByText('Resgate de Paris registrado.')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/recompensas')
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2))
  expect(screen.getAllByRole('article')[0]).toHaveTextContent(/Paris, França.*78\.000 milhas.*DEMO-/)
  expect(await getAccount(1001)).toEqual(before)
})

it('redeems once even when a double click finds the confirmation still open', async () => {
  let posts = 0
  api.defaults.adapter = async (config) => {
    if (config.url === '/contas/1001/milhas/resgates' && config.method === 'post') posts++
    return mock(config)
  }
  renderTravel('/viagens/nova-york')
  await screen.findByText('101.220 milhas')
  await userEvent.click(redeemButton())

  const confirm = confirmButton()
  // The button accepts clicks again just before the next page replaces the dialog
  const clickAgain = new MutationObserver(() => {
    if (!confirm.hasAttribute('aria-busy')) confirm.click()
  })
  clickAgain.observe(confirm, { attributeFilter: ['aria-busy'] })
  confirm.click()

  expect(await screen.findAllByText('Resgate de Nova York registrado.')).toHaveLength(1)
  expect(posts).toBe(1)
  clickAgain.disconnect()
})

it('does not spend the miles twice when the answer is lost, even after closing the dialog', async () => {
  let isLost = true
  api.defaults.adapter = async (config) => {
    const response = await mock(config)
    if (config.method === 'post' && isLost) {
      isLost = false
      throw new AxiosError('offline', AxiosError.ERR_NETWORK, config)
    }
    return response
  }
  renderTravel('/viagens/nova-york')
  await screen.findByText('101.220 milhas')
  await userEvent.click(redeemButton())
  await userEvent.click(confirmButton())
  expect(await screen.findByRole('alert')).toHaveTextContent('suas milhas antes de tentar')

  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  await userEvent.click(redeemButton())
  await userEvent.click(confirmButton())
  expect(await screen.findByText('Resgate de Nova York registrado.')).toBeInTheDocument()
  expect(await redemptions()).toEqual(['nova-york', 'roma'])
  expect((await getMilesSummary(1001, 30)).saldo).toBe(37_220)
})

it('explains how many miles are missing and does not open the confirmation', async () => {
  renderTravel('/viagens/maldivas')
  await waitFor(() =>
    expect(redeemButton()).toHaveAccessibleDescription('Faltam 43.780 milhas para este destino.'),
  )
  await userEvent.click(redeemButton())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('updates the balance after a refusal', async () => {
  renderTravel('/viagens/paris')
  await screen.findByText('101.220 milhas')
  await userEvent.click(redeemButton())
  // Spent somewhere else while the confirmation was open
  await redeemPackage(1001, 'nova-york', 'other')

  await userEvent.click(confirmButton())
  expect(await screen.findByRole('alert')).toHaveTextContent('Milhas insuficientes')
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(await screen.findByText('37.220 milhas')).toBeInTheDocument()
  expect(screen.getByText('Faltam 40.780 milhas para este destino.')).toBeInTheDocument()
})

it('reports failures and recovers', async () => {
  api.defaults.adapter = offline
  const { unmount } = renderTravel('/viagens')
  expect(await screen.findAllByRole('alert')).toHaveLength(3)
  expect(screen.getAllByRole('article')).toHaveLength(8)
  unmount()

  renderTravel('/viagens/paris')
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o preço')
  await userEvent.click(redeemButton())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  api.defaults.adapter = mock
  await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByText('78.000 milhas')).toBeInTheDocument()
})

it('invites to the catalog without rewards or with an unknown destination', async () => {
  api.defaults.adapter = async (config) => {
    const response = await mock(config)
    const empty = JSON.stringify({ itens: [], pagina: 0, tamanho: 10, total: 0 })
    return config.url?.endsWith('/resgates') ? { ...response, data: empty } : response
  }
  const { unmount } = renderTravel('/recompensas')
  expect(await screen.findByText('Nenhuma recompensa ainda')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ver destinos' })).toHaveAttribute('href', '/viagens')
  unmount()

  renderTravel('/viagens/marte')
  expect(screen.getByRole('heading', { name: 'Destino não encontrado' })).toBeInTheDocument()
})
