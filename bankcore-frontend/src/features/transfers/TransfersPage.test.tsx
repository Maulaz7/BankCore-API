import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosAdapter } from 'axios'
import { beforeEach, expect, it } from 'vitest'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { renderPage } from '@/test/renderPage'
import { TransfersPage } from './TransfersPage'

let mock: AxiosAdapter

beforeEach(() => {
  localStorage.clear()
  mock = createMockAdapter({ latency: 0, signedInAs: 1001 })
  api.defaults.adapter = mock
})

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function fillAndContinue(destination: string, digits: string) {
  await userEvent.type(screen.getByLabelText('Conta de destino'), destination)
  await userEvent.type(screen.getByLabelText('Valor'), digits)
  await click('Continuar')
}

it('confirms the recipient before sending', async () => {
  renderPage(<TransfersPage />)
  await screen.findByText('Saldo disponível: R$ 1.500,00')
  await fillAndContinue('1002', '30000')

  expect(await screen.findByText('Guilherme · Conta 1002')).toBeInTheDocument()
  expect(screen.getByText('R$ 300,00')).toBeInTheDocument()
  // A repeated Enter must not confirm
  expect(screen.getByRole('button', { name: 'Confirmar transferência' })).not.toHaveFocus()
  await click('Confirmar transferência')

  expect(
    await screen.findByText('Transferência de R$ 300,00 para Guilherme realizada.'),
  ).toBeInTheDocument()
  expect(screen.getByLabelText('Conta de destino')).toHaveValue('')
  expect(await screen.findByText('Saldo disponível: R$ 1.200,00')).toBeInTheDocument()
})

it('points to the fields that need attention', async () => {
  renderPage(<TransfersPage />)
  await click('Continuar')
  const destination = screen.getByLabelText('Conta de destino')
  expect(destination).toHaveFocus()
  expect(destination).toHaveAccessibleDescription('Informe o número da conta.')
  expect(screen.getByLabelText('Valor')).toBeInvalid()

  await fillAndContinue('1001', '100')
  expect(destination).toHaveAccessibleDescription('Informe uma conta diferente da sua.')

  await userEvent.clear(destination)
  await userEvent.type(destination, '9999')
  await click('Continuar')
  await waitFor(() => expect(destination).toHaveAccessibleDescription('Conta não encontrada.'))
})

it('does not send twice when the confirmation is lost and the user goes back', async () => {
  let loseResponse = true
  api.defaults.adapter = async (config) => {
    const response = await mock(config)
    if (config.url === '/transferencias' && loseResponse) {
      loseResponse = false
      throw new AxiosError('lost', AxiosError.ERR_NETWORK, config)
    }
    return response
  }
  renderPage(<TransfersPage />)
  await fillAndContinue('1002', '30000')
  await screen.findByText('Guilherme · Conta 1002')
  await click('Confirmar transferência')
  expect(await screen.findByRole('alert')).toHaveTextContent('Confira o extrato')

  await click('Voltar')
  await click('Continuar')
  await screen.findByText('Guilherme · Conta 1002')
  await click('Confirmar transferência')

  expect(await screen.findByText(/realizada\.$/)).toBeInTheDocument()
  expect(await screen.findByText('Saldo disponível: R$ 1.200,00')).toBeInTheDocument()
})
