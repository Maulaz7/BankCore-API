import { LogOut } from 'lucide-react'
import { useCurrentSession, useSession } from './sessionContext'
import styles from './UserPanel.module.css'

type UserPanelProps = {
  /** Runs before signing out, for example to close the menu. */
  onSignOut?: () => void
}

export function UserPanel({ onSignOut }: UserPanelProps) {
  const { numero, titular } = useCurrentSession()
  const { signOut } = useSession()

  return (
    <div className={styles.panel}>
      <div className={styles.user}>
        <p className={styles.name}>{titular}</p>
        <p className={styles.account}>Conta {numero}</p>
      </div>
      <button
        type="button"
        title="Sair"
        className={styles.signOut}
        onClick={() => {
          onSignOut?.()
          void signOut()
        }}
      >
        <LogOut size={20} aria-hidden="true" className={styles.icon} />
        <span className={styles.label}>Sair</span>
      </button>
    </div>
  )
}
