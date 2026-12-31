import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosAdapter } from 'axios'
import { beforeEach, expect, it } from 'vitest'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { renderPage } from '@/test/renderPage'
import { DashboardPage } from './DashboardPage'

const offline: AxiosAdapter = (config) =>
  Promise.reject(new AxiosError('offline', AxiosError.ERR_NETWORK, config))

beforeEach(() => {
  localStorage.clear()
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
})

it('shows the balance and the seven latest transactions', async () => {
  renderPage(<DashboardPage />)
  expect(screen.getByText('Carregando saldo')).toBeInTheDocument()

  expect(await screen.findByText('R$ 1.500,00')).toBeInTheDocument()

  const list = within(await screen.findByRole('region', { name: 'Últimas movimentações' }))
  const items = await list.findAllByRole('listitem')
  expect(items).toHaveLength(7)
  expect(items[0]).toHaveTextContent(/Saque.*-R\$\s150,00/)
  expect(items[1]).toHaveTextContent(/Transferência recebida.*\+R\$\s250,00/)
})

it('hides the balance and remembers the choice', async () => {
  const { unmount } = renderPage(<DashboardPage />)
  await screen.findByText('R$ 1.500,00')
  await userEvent.click(screen.getByRole('button', { name: 'Ocultar saldo' }))
  expect(screen.queryByText('R$ 1.500,00')).not.toBeInTheDocument()

  unmount()
  renderPage(<DashboardPage />)
  expect(await screen.findByText('Saldo oculto')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Mostrar saldo' }))
  expect(screen.getByText('R$ 1.500,00')).toBeInTheDocument()
})

it('recovers from a failure when the user retries', async () => {
  api.defaults.adapter = offline
  renderPage(<DashboardPage />)
  const [balanceAlert] = await screen.findAllByRole('alert')
  expect(balanceAlert).toHaveTextContent('Não foi possível carregar o saldo')

  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
  await userEvent.click(within(balanceAlert).getByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByText('R$ 1.500,00')).toBeInTheDocument()
})

it('explains an account without transactions', async () => {
  const mock = createMockAdapter({ latency: 0, signedInAs: 1001 })
  api.defaults.adapter = async (config) => {
    if (!config.url?.endsWith('/movimentacoes')) return mock(config)
    const data = { itens: [], pagina: 0, tamanho: 5, total: 0 }
    return { data, status: 200, statusText: '', headers: {}, config }
  }
  renderPage(<DashboardPage />)
  expect(await screen.findByText('Nenhuma movimentação')).toBeInTheDocument()
})

it('deposits and refreshes the balance and the list', async () => {
  renderPage(<DashboardPage />)
  await screen.findByText('R$ 1.500,00')
  await userEvent.click(screen.getByRole('button', { name: 'Depositar' }))

  const dialog = within(screen.getByRole('dialog', { name: 'Depositar' }))
  expect(dialog.getByLabelText('Valor')).toHaveFocus()
  await userEvent.keyboard('10050{Enter}')

  expect(await screen.findByText('Depósito de R$ 100,50 realizado.')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await screen.findByText('R$ 1.600,50')).toBeInTheDocument()
  const list = within(screen.getByRole('region', { name: 'Últimas movimentações' }))
  expect((await list.findAllByRole('listitem'))[0]).toHaveTextContent('+R$ 100,50')
})

it('keeps the withdrawal open when it is refused', async () => {
  renderPage(<DashboardPage />)
  await screen.findByText('R$ 1.500,00')
  await userEvent.click(screen.getByRole('button', { name: 'Sacar' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Sacar' }))

  await userEvent.click(dialog.getByRole('button', { name: 'Sacar' }))
  expect(dialog.getByLabelText('Valor')).toHaveAccessibleDescription(
    'Informe um valor maior que zero.',
  )

  await userEvent.type(dialog.getByLabelText('Valor'), '150001')
  await userEvent.click(dialog.getByRole('button', { name: 'Sacar' }))
  expect(await dialog.findByRole('alert')).toHaveTextContent('Saldo insuficiente.')
  expect(screen.getByText('R$ 1.500,00')).toBeInTheDocument()
})

/** Zero in every month except the last two. */
function withSummary(
  previous: [entradas: string, saidas: string],
  current: [entradas: string, saidas: string],
) {
  const mock = createMockAdapter({ latency: 0, signedInAs: 1001 })
  api.defaults.adapter = async (config) => {
    if (!config.url?.endsWith('/resumo')) return mock(config)
    const meses = Array.from({ length: 12 }, (_, i) => {
      const [entradas, saidas] = i === 11 ? current : i === 10 ? previous : ['0.00', '0.00']
      return { mes: `2026-${String(i + 1).padStart(2, '0')}`, entradas, saidas }
    })
    return { data: { meses }, status: 200, statusText: '', headers: {}, config }
  }
}

const card = (name: string) => screen.findByRole('region', { name })

it('compares the month with the previous one', async () => {
  withSummary(['200.00', '100.00'], ['250.00', '50.00'])
  const { unmount } = renderPage(<DashboardPage />)
  await screen.findByRole('list', { name: 'Meses' })
  expect(await card('Entradas do mês')).toHaveTextContent(/250,00.*25% a mais que em novembro/)
  expect(await card('Saídas do mês')).toHaveTextContent(/50,00.*50% a menos que em novembro/)

  // There is no percentage of zero
  unmount()
  withSummary(['0.00', '80.00'], ['250.00', '80.00'])
  renderPage(<DashboardPage />)
  await screen.findByRole('list', { name: 'Meses' })
  expect(await card('Entradas do mês')).toHaveTextContent('Nada em novembro')
  expect(await card('Saídas do mês')).toHaveTextContent('Igual a novembro')
})

it('shows the amounts of the selected month', async () => {
  withSummary(['200.00', '100.00'], ['250.00', '50.00'])
  renderPage(<DashboardPage />)
  const chart = within(await card('Entradas e saídas em 12 meses'))
  const november = await chart.findByRole('button', {
    name: /novembro de 2026: entradas R\$\s200,00, saídas R\$\s100,00/,
  })
  expect(chart.getByRole('button', { pressed: true })).toHaveAccessibleName(/dezembro/)
  expect(chart.queryByText('novembro de 2026')).not.toBeInTheDocument()

  await userEvent.click(november)
  expect(chart.getByRole('button', { pressed: true })).toBe(november)
  expect(chart.getByText('novembro de 2026')).toBeInTheDocument()
})

it('explains a chart without data and recovers from a failure', async () => {
  withSummary(['0.00', '0.00'], ['0.00', '0.00'])
  const { unmount } = renderPage(<DashboardPage />)
  expect(await screen.findByText('Ainda não há o que mostrar')).toBeInTheDocument()
  unmount()

  const mock = createMockAdapter({ latency: 0, signedInAs: 1001 })
  api.defaults.adapter = (config) =>
    config.url?.endsWith('/resumo') ? offline(config) : mock(config)
  renderPage(<DashboardPage />)
  const chart = within(await card('Entradas e saídas em 12 meses'))
  expect(await chart.findByRole('alert')).toHaveTextContent('Não foi possível carregar o resumo')
  expect(await card('Entradas do mês')).toHaveTextContent('Indisponível no momento')

  api.defaults.adapter = mock
  await userEvent.click(chart.getByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByRole('list', { name: 'Meses' })).toBeInTheDocument()
})
