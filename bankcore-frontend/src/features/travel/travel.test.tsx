import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
import { listRewards, redeemPackage } from './travelService'

beforeEach(() => sessionStorage.clear())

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

const totalOf = (name: string) => screen.getByText(name).nextElementSibling

it('shows the balance, the totals of the period and the catalog', async () => {
  renderTravel('/viagens')
  const member = within(screen.getByRole('region', { name: 'Saldo de milhas' }))
  expect(await member.findByText('96.500 milhas')).toBeInTheDocument()
  expect(member.getByText('Suficiente para 5 destinos do catálogo.')).toBeInTheDocument()
  expect(totalOf('Milhas acumuladas')).toHaveTextContent('166.500 milhas')
  expect(totalOf('Milhas utilizadas')).toHaveTextContent('70.000 milhas')

  await userEvent.click(screen.getByRole('button', { name: '30 dias' }))
  await waitFor(() => expect(totalOf('Milhas acumuladas')).toHaveTextContent('8.600 milhas'))
  expect(totalOf('Milhas utilizadas')).toHaveTextContent('0 milhas')

  const catalog = within(screen.getByRole('region', { name: 'Destinos para resgatar' }))
  expect(catalog.getAllByRole('article')).toHaveLength(8)
  expect(catalog.getByText(/são fictícios/)).toBeInTheDocument()
  expect(catalog.getAllByText('Você tem milhas suficientes')).toHaveLength(5)
  expect(catalog.getByText('Faltam 13.500 milhas')).toBeInTheDocument()
  expect(catalog.getByRole('link', { name: 'Ver detalhes de Dubai' })).toHaveAttribute(
    'href',
    '/viagens/dubai',
  )
})

it('goes through the pages of the history', async () => {
  renderTravel('/viagens')
  const history = within(screen.getByRole('region', { name: 'Histórico de milhas' }))
  expect(await history.findByText('Resgate: Roma, Itália')).toBeInTheDocument()
  expect(history.getByText('-70.000 milhas')).toBeInTheDocument()

  await userEvent.click(history.getByRole('button', { name: 'Próxima página' }))
  await userEvent.click(history.getByRole('button', { name: 'Próxima página' }))
  expect(await history.findByText('Bônus de boas-vindas')).toBeInTheDocument()
  expect(history.getByText('Página 3 de 3')).toBeInTheDocument()
})

it('redeems after the confirmation, without touching the balance in reais', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
  const before = await getAccount(1001)
  const { router } = renderTravel('/viagens/paris')
  await screen.findByText('96.500 milhas')

  await userEvent.click(screen.getByRole('button', { name: 'Resgatar pacote' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Confirmar resgate' }))
  expect(dialog.getByRole('group', { name: 'Confira os dados do resgate' })).toHaveFocus()
  expect(dialog.getByText('Paris, França')).toBeInTheDocument()
  expect(dialog.getByText('18.500 milhas')).toBeInTheDocument()

  await userEvent.click(dialog.getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByText('96.500 milhas')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Resgatar pacote' }))
  await userEvent.dblClick(screen.getByRole('button', { name: 'Confirmar resgate' }))
  expect(
    await screen.findByText('Resgate de Paris registrado. Saldo: 18.500 milhas.'),
  ).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/recompensas')
  const rewards = await screen.findAllByRole('article')
  expect(rewards).toHaveLength(2)
  expect(rewards[0]).toHaveTextContent(/Paris, França.*78\.000 milhas.*DEMO-/)
  expect(await getAccount(1001)).toEqual(before)
})

it('redeems once even when a double click finds the confirmation still open', async () => {
  const entry = { id: 'a', description: 'Bônus', miles: 300_000, date: new Date().toISOString() }
  sessionStorage.setItem('bankcore:travel:1001', JSON.stringify([entry]))
  renderTravel('/viagens/paris')
  await screen.findByText('300.000 milhas')
  await userEvent.click(screen.getByRole('button', { name: 'Resgatar pacote' }))

  const confirm = screen.getByRole('button', { name: 'Confirmar resgate' })
  // The button accepts clicks again just before the next page replaces the dialog
  const clickAgain = new MutationObserver(() => {
    if (!confirm.hasAttribute('aria-busy')) confirm.click()
  })
  clickAgain.observe(confirm, { attributeFilter: ['aria-busy'] })
  confirm.click()

  expect(await screen.findAllByText(/Resgate de Paris registrado/)).toHaveLength(1)
  expect(await listRewards(1001)).toHaveLength(1)
  clickAgain.disconnect()
})

it('explains how many miles are missing and does not open the confirmation', async () => {
  renderTravel('/viagens/maldivas')
  const redeem = screen.getByRole('button', { name: 'Resgatar pacote' })
  await waitFor(() =>
    expect(redeem).toHaveAccessibleDescription('Faltam 48.500 milhas para este destino.'),
  )
  await userEvent.click(redeem)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('checks the balance again when confirming', async () => {
  renderTravel('/viagens/paris')
  await screen.findByText('96.500 milhas')
  await userEvent.click(screen.getByRole('button', { name: 'Resgatar pacote' }))
  // Spent somewhere else while the confirmation was open
  await redeemPackage(1001, 'nova-york', 'other')

  await userEvent.click(screen.getByRole('button', { name: 'Confirmar resgate' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Milhas insuficientes: faltam 45.500 milhas.',
  )
})

it('invites to the catalog without rewards or with an unknown destination', async () => {
  sessionStorage.setItem('bankcore:travel:1001', '[]')
  const { unmount } = renderTravel('/recompensas')
  expect(await screen.findByText('Nenhuma recompensa ainda')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ver destinos' })).toHaveAttribute('href', '/viagens')
  unmount()

  renderTravel('/viagens/marte')
  expect(screen.getByRole('heading', { name: 'Destino não encontrado' })).toBeInTheDocument()
})
