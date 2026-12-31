import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ToastProvider } from '@/components/ui/Toast/ToastProvider'
import { SessionContext, type SessionApi } from '@/features/auth/sessionContext'

const session: SessionApi = {
  state: { status: 'authenticated', session: { numero: 1001, titular: 'Sophia' } },
  signIn: async () => {},
  signOut: async () => {},
  retry: () => {},
}

/** Renders a page signed in as account 1001. Returns the router to check the URL. */
export function renderPage(page: ReactElement, url = '/') {
  const router = createMemoryRouter([{ path: '*', element: page }], { initialEntries: [url] })
  const view = render(
    <ToastProvider>
      <SessionContext value={session}>
        <RouterProvider router={router} />
      </SessionContext>
    </ToastProvider>,
  )
  return { ...view, router }
}
