import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, it } from 'vitest'
import { ToastProvider } from '@/components/ui/Toast/ToastProvider'
import { paths } from '@/config/paths'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { renderPage } from '@/test/renderPage'
import { ChangePasswordPage } from './ChangePasswordPage'
import { LoginPage } from './LoginPage'
import { OpenAccountPage } from './OpenAccountPage'
import { SessionProvider } from './SessionProvider'
import { createSession } from './sessionService'

const type = (label: string, text: string) => userEvent.type(screen.getByLabelText(label), text)
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

function renderOpenAccount() {
  api.defaults.adapter = createMockAdapter({ latency: 0 })
  const router = createMemoryRouter(
    [
      { path: paths.openAccount, element: <OpenAccountPage /> },
      { path: paths.login, element: <LoginPage /> },
      { path: paths.dashboard, element: <h1>Dashboard</h1> },
    ],
    { initialEntries: [paths.openAccount] },
  )
  render(
    <ToastProvider>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </ToastProvider>,
  )
}

it('opens an account, shows its number and signs in with it', async () => {
  renderOpenAccount()
  await type('Nome completo', 'Maria Lima')
  await type('Senha', 'um-segredo-bom')
  await type('Confirme a senha', 'um-segredo-bom')
  await click('Abrir conta')

  const summary = await screen.findByRole('group', { name: 'Número da sua conta' })
  expect(summary).toHaveFocus()
  const number = within(summary).getByText(/^\d{8}$/).textContent

  await userEvent.click(screen.getByRole('link', { name: 'Entrar na conta' }))
  expect(await screen.findByLabelText('Número da conta')).toHaveValue(number)
  await type('Senha', 'um-segredo-bom')
  await click('Entrar')
  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
})

it('points to the field to correct when opening an account', async () => {
  renderOpenAccount()
  await click('Abrir conta')
  expect(screen.getByLabelText('Nome completo')).toHaveFocus()
  expect(screen.getByLabelText('Senha')).toBeInvalid()

  await type('Nome completo', 'Maria Lima')
  await type('Senha', '12345678')
  await type('Confirme a senha', '1234567')
  await click('Abrir conta')
  expect(screen.getByLabelText('Confirme a senha')).toHaveAccessibleDescription(
    'As senhas não são iguais.',
  )

  // Only the API knows the common passwords
  await type('Confirme a senha', '8')
  await click('Abrir conta')
  expect(await screen.findByText(/muito comum/)).toBeInTheDocument()
  expect(screen.getByLabelText('Senha')).toHaveFocus()
})

it('changes the password', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
  renderPage(<ChangePasswordPage />)
  await type('Senha atual', 'errada')
  await type('Nova senha', 'um-segredo-bom')
  await type('Confirme a nova senha', 'um-segredo-bom')
  await click('Alterar senha')
  expect(await screen.findByText('A senha atual está incorreta.')).toBeInTheDocument()
  expect(screen.getByLabelText('Senha atual')).toHaveFocus()

  await userEvent.clear(screen.getByLabelText('Senha atual'))
  await type('Senha atual', '123456')
  await click('Alterar senha')
  expect(await screen.findByText(/^Senha alterada/)).toBeInTheDocument()
  expect(screen.getByLabelText('Nova senha')).toHaveValue('')

  await expect(createSession({ numero: 1001, senha: '123456' })).rejects.toThrow()
  await expect(createSession({ numero: 1001, senha: 'um-segredo-bom' })).resolves.toBeDefined()
})
