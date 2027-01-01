import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosAdapter } from 'axios'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { renderPage } from '@/test/renderPage'
import { StocksPage } from './StocksPage'
import { StocksSummary } from './StocksSummary'
import { getQuotes, getStockHistory } from './stockService'

const offline: AxiosAdapter = (config) =>
  Promise.reject(new AxiosError('offline', AxiosError.ERR_NETWORK, config))

let mock: AxiosAdapter

beforeEach(() => {
  mock = createMockAdapter({ latency: 0, signedInAs: 1001 })
  api.defaults.adapter = mock
})

afterEach(() => {
  vi.useRealTimers()
})

const list = async () => within(await screen.findByRole('region', { name: 'Ações' }))

it('opens the first favorite and keeps the choice in the URL', async () => {
  const { router } = renderPage(<StocksPage />)
  expect(await screen.findByRole('region', { name: 'Grão Nobre Alimentos' })).toBeInTheDocument()
  expect((await list()).getAllByRole('listitem')).toHaveLength(10)

  await userEvent.click((await list()).getByRole('button', { name: /^NUVM/ }))
  expect(await screen.findByRole('region', { name: 'Nuvem Alta Tecnologia' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Ano' }))
  expect(router.state.location.search).toBe('?acao=NUVM&periodo=ANO')
  expect(await screen.findByText('em 12 meses')).toBeInTheDocument()
})

it('tolerates an unknown stock and period in the URL', async () => {
  renderPage(<StocksPage />, '/?acao=XXXX&periodo=toString')
  expect(await screen.findByRole('region', { name: 'Grão Nobre Alimentos' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Mês' })).toHaveAttribute('aria-pressed', 'true')
})

it('reads the chart with the keyboard', async () => {
  renderPage(<StocksPage />, '/?acao=NUVM&periodo=DIA')
  const chart = await screen.findByRole('slider', { name: /Nuvem Alta Tecnologia/ })
  const { pontos } = await getStockHistory('NUVM', 'DIA')
  expect(chart).toHaveValue('60')

  fireEvent.change(chart, { target: { value: '0' } })
  expect(chart).toHaveAttribute(
    'aria-valuetext',
    expect.stringContaining(pontos[0].preco.replace('.', ',')),
  )
  fireEvent.blur(chart)
  expect(chart).toHaveValue('60')
})

it('saves favorites and filters by them without losing the focus', async () => {
  renderPage(<StocksPage />)
  const star = (await list()).getByRole('button', { name: 'Favoritar Farol Seguros' })
  await userEvent.click(star)
  expect(star).toHaveAttribute('aria-pressed', 'true')
  await waitFor(async () =>
    expect((await getQuotes()).acoes.find(({ codigo }) => codigo === 'FARL')?.favorita).toBe(true),
  )

  const filter = screen.getByRole('button', { name: 'Só favoritas' })
  await userEvent.click(filter)
  expect((await list()).getAllByRole('listitem')).toHaveLength(4)
  await userEvent.click(star)
  expect((await list()).getAllByRole('listitem')).toHaveLength(3)
  expect(filter).toHaveFocus()
})

it('undoes a favorite that was not saved', async () => {
  renderPage(<StocksPage />)
  const star = (await list()).getByRole('button', { name: 'Favoritar Farol Seguros' })
  // Otherwise the chart could fail too, with the same message
  await screen.findByRole('slider')
  api.defaults.adapter = offline
  await userEvent.click(star)
  expect(await screen.findByText(/conectar ao servidor/)).toBeInTheDocument()
  expect(star).toHaveAttribute('aria-pressed', 'false')
})

it('keeps the last prices when a refresh fails', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  renderPage(<StocksPage />)
  await screen.findByRole('slider')

  api.defaults.adapter = offline
  await act(() => vi.advanceTimersByTimeAsync(30_000))
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível atualizar os preços')
  expect((await list()).getAllByRole('listitem')).toHaveLength(10)
  expect(screen.getByRole('slider')).toBeInTheDocument()

  api.defaults.adapter = mock
  await act(() => vi.advanceTimersByTimeAsync(30_000))
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
})

it('recovers when the first load fails', async () => {
  api.defaults.adapter = offline
  renderPage(<StocksPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('carregar as cotações')
  api.defaults.adapter = mock
  await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByRole('slider')).toBeInTheDocument()
})

it('summarizes the favorites with links to each one', async () => {
  renderPage(<StocksSummary />)
  const links = within(await screen.findByRole('list', { name: 'Ações' })).getAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/bolsa?acao=GRNL',
    '/bolsa?acao=NUVM',
    '/bolsa?acao=VLUZ',
  ])
})

it('simulates a history that ends at the quoted price', async () => {
  const { acoes } = await getQuotes()
  for (const { codigo, preco } of acoes) {
    const { pontos } = await getStockHistory(codigo, 'ANO')
    expect(pontos).toHaveLength(61)
    expect(pontos[60].preco).toBe(preco)
    const prices = pontos.map((point) => Number(point.preco))
    expect(Math.min(...prices)).toBeGreaterThan(1)
    expect(Math.max(...prices) / Math.min(...prices)).toBeGreaterThan(1.05)
  }
})
