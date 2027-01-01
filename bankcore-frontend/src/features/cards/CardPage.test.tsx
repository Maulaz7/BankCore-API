import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosAdapter } from 'axios'
import { beforeEach, expect, it } from 'vitest'
import { getAccount } from '@/features/accounts/accountService'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { renderPage } from '@/test/renderPage'
import { CardPage } from './CardPage'
import { CardSummary } from './CardSummary'
import { getCard, payBill, purchase, requestCard, setCardBlocked } from './cardService'

let mock: AxiosAdapter

beforeEach(() => {
  mock = createMockAdapter({ latency: 0, signedInAs: 1001 })
  api.defaults.adapter = mock
})

/** Account 1001 starts with a card. This one starts without it. */
function withoutCard() {
  let requested = false
  api.defaults.adapter = async (config) => {
    if (config.url?.endsWith('/cartao')) {
      if (config.method === 'post') requested = true
      if (!requested) return { data: '', status: 204, statusText: '', headers: {}, config }
    }
    return mock(config)
  }
}

const bill = () => within(screen.getByRole('region', { name: 'Fatura atual' }))

it('shows the full number only when asked', async () => {
  renderPage(<CardPage />)
  const show = await screen.findByRole('button', { name: 'Mostrar número' })
  expect(screen.getByText(/^Cartão com final \d{4}$/)).toBeInTheDocument()

  await userEvent.click(show)
  expect(await screen.findByText(/^9000( \d{4}){3}$/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Ocultar número' }))
  expect(screen.queryByText(/^9000/)).not.toBeInTheDocument()
})

it('buys within the limit and pays the whole bill', async () => {
  renderPage(<CardPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Simular compra' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Simular compra' }))
  expect(dialog.getByLabelText('Estabelecimento')).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(dialog.getByLabelText('Estabelecimento')).toHaveAccessibleDescription(
    'Informe o estabelecimento.',
  )

  await userEvent.type(dialog.getByLabelText('Estabelecimento'), 'Padaria')
  await userEvent.type(dialog.getByLabelText('Valor'), '300000{Enter}')
  expect(await dialog.findByRole('alert')).toHaveTextContent('Limite insuficiente.')

  await userEvent.clear(dialog.getByLabelText('Valor'))
  await userEvent.type(dialog.getByLabelText('Valor'), '2795{Enter}')
  expect(await screen.findByText('Compra de R$ 27,95 em Padaria realizada. Você ganhou 279 milhas.')).toBeInTheDocument()
  expect(await bill().findByText('R$ 500,00')).toBeInTheDocument()
  const list = within(screen.getByRole('region', { name: 'Compras e pagamentos' }))
  expect((await list.findAllByRole('listitem'))[0]).toHaveTextContent(/Padaria.*R\$\s27,95/)

  await userEvent.click(bill().getByRole('button', { name: 'Pagar fatura' }))
  const payment = within(screen.getByRole('dialog', { name: 'Pagar fatura' }))
  expect(payment.getByLabelText('Valor')).toHaveValue('R$\u00a0500,00')
  await userEvent.click(payment.getByRole('button', { name: 'Pagar' }))
  expect(await screen.findByText('Pagamento de R$ 500,00 realizado.')).toBeInTheDocument()
  const paid = await bill().findByRole('button', { name: 'Nada a pagar' })
  expect((await getAccount(1001)).saldo).toBe('1000.00')

  await userEvent.click(paid)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('waits for the new bill before offering to pay it', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 60, signedInAs: 1001 })
  renderPage(<CardPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Simular compra' }))
  await userEvent.keyboard('Padaria{Tab}2795{Enter}')
  await screen.findByText('Compra de R$ 27,95 em Padaria realizada. Você ganhou 279 milhas.')

  const pay = bill().getByRole('button', { name: 'Pagar fatura' })
  await userEvent.click(pay)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await bill().findByText('R$ 500,00')
  await userEvent.click(pay)
  expect(screen.getByLabelText('Valor')).toHaveValue('R$\u00a0500,00')
})

it('blocks and unblocks the card', async () => {
  renderPage(<CardPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Bloquear' }))
  const unblock = await screen.findByRole('button', { name: 'Desbloquear' })
  expect(unblock).toHaveFocus()
  expect(screen.getByText('Bloqueado')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Simular compra' }))
  const dialog = within(screen.getByRole('dialog'))
  await userEvent.type(dialog.getByLabelText('Estabelecimento'), 'Loja')
  await userEvent.type(dialog.getByLabelText('Valor'), '100{Enter}')
  expect(await dialog.findByRole('alert')).toHaveTextContent('O cartão está bloqueado.')
  await userEvent.click(dialog.getByRole('button', { name: 'Fechar' }))

  await userEvent.click(unblock)
  expect(await screen.findByRole('button', { name: 'Bloquear' })).toBeInTheDocument()
})

it('requests a card and keeps the keyboard focus on the page', async () => {
  withoutCard()
  renderPage(<CardPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Pedir cartão' }))
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Mostrar número' })).toHaveFocus(),
  )
})

it('invites customers without a card and reports failures', async () => {
  withoutCard()
  const { unmount } = renderPage(<CardSummary />)
  expect(await screen.findByRole('link', { name: 'Conhecer o cartão' })).toHaveAttribute(
    'href',
    '/cartao',
  )
  unmount()

  api.defaults.adapter = (config) =>
    Promise.reject(new AxiosError('offline', AxiosError.ERR_NETWORK, config))
  renderPage(<CardSummary />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o cartão')
  api.defaults.adapter = mock
  await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  expect(await screen.findByText('R$ 472,05')).toBeInTheDocument()
  expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '16')
})

it('follows the rules of the API in the simulation', async () => {
  const before = await getCard(1001)
  expect(await requestCard(1001)).toEqual(before)

  await expect(payBill(1001, '472.06', 'a')).rejects.toMatchObject({
    code: 'PAGAMENTO_ACIMA_DA_FATURA',
  })
  await expect(
    purchase(1001, { estabelecimento: '<b>', valor: '1.00' }, 'b'),
  ).rejects.toMatchObject({ code: 'ESTABELECIMENTO_INVALIDO' })

  // Paying still works while blocked, and repeating the key does not pay twice
  await setCardBlocked(1001, true)
  const first = await payBill(1001, '72.05', 'c')
  expect(await payBill(1001, '72.05', 'c')).toEqual(first)
  expect(await getCard(1001)).toMatchObject({ fatura: '400.00', disponivel: '2600.00' })
})
