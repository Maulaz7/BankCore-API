import { KeyRound, LogOut } from 'lucide-react'
import { NavLink } from 'react-router'
import { paths } from '@/config/paths'
import { cx } from '@/utils/cx'
import { useCurrentSession, useSession } from './sessionContext'
import styles from './UserPanel.module.css'

type UserPanelProps = {
  /** Runs when an option is chosen, for example to close the menu. */
  onSelect?: () => void
}

export function UserPanel({ onSelect }: UserPanelProps) {
  const { numero, titular } = useCurrentSession()
  const { signOut } = useSession()

  return (
    <div className={styles.panel}>
      <div className={styles.user}>
        <p className={styles.name}>{titular}</p>
        <p className={styles.account}>Conta {numero}</p>
      </div>
      <NavLink
        to={paths.changePassword}
        title="Alterar senha"
        onClick={onSelect}
        className={({ isActive }) => cx(styles.option, isActive && styles.active)}
      >
        <KeyRound size={20} aria-hidden="true" className={styles.icon} />
        <span className={styles.label}>Alterar senha</span>
      </NavLink>
      <button
        type="button"
        title="Sair"
        className={cx(styles.option, styles.signOut)}
        onClick={() => {
          onSelect?.()
          void signOut()
        }}
      >
        <LogOut size={20} aria-hidden="true" className={styles.icon} />
        <span className={styles.label}>Sair</span>
      </button>
    </div>
  )
}
