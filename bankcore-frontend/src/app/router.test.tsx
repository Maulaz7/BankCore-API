import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { api } from '@/services/api'
import { createMockAdapter } from '@/services/mock/mockAdapter'
import { App } from './App'

vi.mock('@/features/dashboard/DashboardPage', () => ({
  DashboardPage: () => {
    throw new Error('render failure')
  },
}))

it('shows the error page inside the layout when a page fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  api.defaults.adapter = createMockAdapter({ latency: 0, signedInAs: 1001 })

  render(<App />)

  expect(await screen.findByRole('heading', { name: 'Algo deu errado' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Extrato' })).toBeInTheDocument()
})
