import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import styles from './Modal.module.css'

type ModalProps = {
  title: string
  /** Keeps the modal open while an operation is running. */
  busy?: boolean
  onClose: () => void
  children: ReactNode
}

/** Open while mounted. Render it conditionally and unmount it in `onClose`. */
export function Modal({ title, busy = false, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // Layout effect: closing before the node leaves the DOM returns focus to the opener
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const requestClose = () => {
    if (!busy) ref.current?.close()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={styles.modal}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      onClose={(event) => {
        // Strict Mode closes and reopens on mount: ignore that late event
        if (!event.currentTarget.open) onClose()
      }}
      onMouseDown={(event) => {
        // The content fills the dialog, so only backdrop clicks target it directly
        if (event.target === event.currentTarget) requestClose()
      }}
    >
      <div className={styles.content}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <IconButton icon={X} label="Fechar" disabled={busy} onClick={requestClose} />
        </header>
        {children}
      </div>
    </dialog>
  )
}
