import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { renderPage } from '@/test/renderPage'
import { StatementPage } from './StatementPage'

beforeEach(() => {
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
})

it('changes page through the URL', async () => {
  const { router } = renderPage(<StatementPage />, '/?pagina=4')
  expect(await screen.findAllByRole('listitem')).toHaveLength(10)

  await userEvent.click(screen.getByRole('button', { name: 'Próxima página' }))
  await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(7))
  expect(screen.getByText('Página 5 de 5')).toBeInTheDocument()
  expect(router.state.location.search).toBe('?pagina=5')

  // Last page: the button stops working but keeps keyboard focus
  const next = screen.getByRole('button', { name: 'Próxima página' })
  expect(next).toHaveFocus()
  await userEvent.click(next)
  expect(router.state.location.search).toBe('?pagina=5')
})

it('filters by type and returns to the first page', async () => {
  const { router } = renderPage(<StatementPage />, '/?pagina=2')
  await screen.findAllByRole('listitem')

  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'Transferências recebidas')
  await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1))
  expect(router.state.location.search).toBe('?tipo=TRANSFERENCIA_RECEBIDA')
})

it('tolerates invalid parameters and pages past the end', async () => {
  const { router } = renderPage(<StatementPage />, '/?tipo=toString&pagina=99')
  expect(await screen.findAllByRole('listitem')).toHaveLength(7)
  expect(router.state.location.search).toBe('?pagina=5')
})
