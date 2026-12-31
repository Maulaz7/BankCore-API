import { RouterProvider } from 'react-router/dom'
import { router } from '@/app/router'
import { ToastProvider } from '@/components/ui/Toast/ToastProvider'
import { SessionProvider } from '@/features/auth/SessionProvider'

export function App() {
  return (
    <ToastProvider>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </ToastProvider>
  )
}
