import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'

const heading = (name: string) => screen.findByRole('heading', { level: 1, name })

it('moves focus to the page heading after navigating, but not on page load', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })
  render(<App />)
  await heading('Dashboard')
  expect(document.body).toHaveFocus()

  await userEvent.click(screen.getByRole('link', { name: 'Extrato' }))
  expect(await heading('Extrato')).toHaveFocus()

  // Changing the filter stays on the same page
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'Saques')
  expect(screen.getByLabelText('Tipo')).toHaveFocus()

  await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
  expect(await heading('Entre na sua conta')).toHaveFocus()
})
