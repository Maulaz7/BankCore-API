import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosAdapter } from 'axios'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it } from 'vitest'
import { ToastProvider } from '@/components/ui/Toast/ToastProvider'
import { paths } from '@/config/paths'
import { getAccount } from '@/features/accounts/accountService'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { LoginPage } from './LoginPage'
import { RequireSession } from './RequireSession'
import { SessionProvider } from './SessionProvider'
import { UserPanel } from './UserPanel'

const offline: AxiosAdapter = (config) =>
  Promise.reject(new AxiosError('offline', AxiosError.ERR_NETWORK, config))

beforeEach(() => {
  sessionStorage.clear()
})

function renderApp(url: string) {
  const router = createMemoryRouter(
    [
      { path: paths.login, element: <LoginPage /> },
      { element: <RequireSession />, children: [{ path: '*', element: <UserPanel /> }] },
    ],
    { initialEntries: [url] },
  )
  render(
    <ToastProvider>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </ToastProvider>,
  )
  return router
}

async function signIn(password: string) {
  await userEvent.type(await screen.findByLabelText('Número da conta'), '1002')
  await userEvent.type(screen.getByLabelText('Senha'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

it('asks for sign-in and then opens the requested page', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0 })
  const router = renderApp('/extrato?tipo=SAQUE')
  await signIn('123456')

  expect(await screen.findByText('Guilherme')).toBeInTheDocument()
  expect(router.state.location).toMatchObject({ pathname: '/extrato', search: '?tipo=SAQUE' })
})

it('refuses a wrong password without mentioning the statement', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0 })
  renderApp('/')
  await signIn('wrong')

  expect(await screen.findByRole('alert')).toHaveTextContent('Conta ou senha incorreta.')
  expect(screen.getByLabelText('Senha')).toHaveValue('')
  expect(screen.getByLabelText('Senha')).toHaveFocus()

  api.defaults.adapter = offline
  await userEvent.type(screen.getByLabelText('Senha'), '123456{Enter}')
  expect(await screen.findByText(/conectar ao servidor/)).toBeInTheDocument()
})

it('returns to sign-in when the session expires, keeping the page', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0, storage: sessionStorage })
  const router = renderApp('/extrato')
  await signIn('123456')
  await screen.findByText('Guilherme')

  sessionStorage.clear()
  await getAccount(1002).catch(() => {})
  expect(await screen.findByRole('alert')).toHaveTextContent('Sua sessão expirou')

  await signIn('123456')
  await screen.findByText('Guilherme')
  expect(router.state.location.pathname).toBe('/extrato')
})

it('starts from the dashboard after signing out', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
  const router = renderApp('/extrato')
  await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))
  expect(await screen.findByLabelText('Senha')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  await signIn('123456')
  await screen.findByText('Guilherme')
  expect(router.state.location.pathname).toBe('/')
})

it('stays signed in when signing out fails', async () => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
  renderApp('/')
  const button = await screen.findByRole('button', { name: 'Sair' })
  api.defaults.adapter = offline
  await userEvent.click(button)

  expect(await screen.findByText(/Não foi possível sair/)).toBeInTheDocument()
  expect(screen.getByText('Sophia')).toBeInTheDocument()
})

it('offers a retry when the session cannot be checked', async () => {
  api.defaults.adapter = offline
  renderApp('/')
  const retry = await screen.findByRole('button', { name: 'Tentar novamente' })

  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
  await userEvent.click(retry)
  expect(await screen.findByText('Sophia')).toBeInTheDocument()
})
