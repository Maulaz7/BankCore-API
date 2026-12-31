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

it('shows the balance and the five latest transactions', async () => {
  renderPage(<DashboardPage />)
  expect(screen.getByText('Carregando saldo')).toBeInTheDocument()

  expect(await screen.findByText('R$ 1.500,00')).toBeInTheDocument()
  expect(screen.getByText('Sophia · Conta 1001')).toBeInTheDocument()

  const list = within(await screen.findByRole('region', { name: 'Últimas movimentações' }))
  const items = await list.findAllByRole('listitem')
  expect(items).toHaveLength(5)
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
  expect((await screen.findAllByRole('listitem'))[0]).toHaveTextContent('+R$ 100,50')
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
