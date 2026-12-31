import { CircleCheck, TriangleAlert, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { cx } from '@/utils/cx'
import styles from './Toast.module.css'
import { ToastContext } from './toastContext'

const SUCCESS_DURATION_MS = 8000

type ToastData = {
  id: number
  tone: 'success' | 'error'
  message: string
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const api = useMemo(() => {
    const show = (tone: ToastData['tone']) => (message: string) => {
      const id = nextId.current++
      setToasts((current) => [...current, { id, tone, message }])
    }
    return { success: show('success'), error: show('error'), clear: () => setToasts([]) }
  }, [])

  return (
    <ToastContext value={api}>
      {children}
      {/* Always mounted: screen readers only announce changes to an existing region */}
      <div role="status" className={styles.region}>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  )
}

type ToastProps = {
  toast: ToastData
  onDismiss: (id: number) => void
}

function Toast({ toast: { id, tone, message }, onDismiss }: ToastProps) {
  const Icon = tone === 'success' ? CircleCheck : TriangleAlert

  useEffect(() => {
    if (tone !== 'success') return
    const timer = setTimeout(() => onDismiss(id), SUCCESS_DURATION_MS)
    return () => clearTimeout(timer)
  }, [id, tone, onDismiss])

  return (
    <div className={cx(styles.toast, styles[tone])}>
      <Icon size={20} aria-hidden="true" className={styles.icon} />
      <p className={styles.message}>{message}</p>
      <IconButton icon={X} label="Dispensar aviso" onClick={() => onDismiss(id)} />
    </div>
  )
}
