import { X } from 'lucide-react'
import type { RefObject } from 'react'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { UserPanel } from '@/features/auth/UserPanel'
import { Brand } from './Brand'
import { MainNav } from './MainNav'
import styles from './MobileMenu.module.css'

type MobileMenuProps = {
  ref: RefObject<HTMLDialogElement | null>
}

/** Native modal dialog: the browser handles Esc, focus trapping and focus return. */
export function MobileMenu({ ref }: MobileMenuProps) {
  const close = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      className={styles.menu}
      onClick={(event) => {
        // The content fills the dialog, so only backdrop clicks target it directly
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <Brand />
          <IconButton icon={X} label="Fechar menu" onClick={close} />
        </div>
        <div className={styles.nav}>
          <MainNav onNavigate={close} />
        </div>
        <UserPanel onSignOut={close} />
      </div>
    </dialog>
  )
}
