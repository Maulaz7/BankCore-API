import { createContext, use } from 'react'

type ToastApi = {
  /** Disappears by itself. */
  success: (message: string) => void
  /** Stays until the user dismisses it. */
  error: (message: string) => void
  clear: () => void
}

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const toast = use(ToastContext)
  if (!toast) throw new Error('useToast must be used inside ToastProvider')
  return toast
}
