import { use } from 'react'
import { SessionContext } from '@/features/auth/sessionContext'
import styles from './UserBadge.module.css'

/** Who is signed in. Empty on pages that do not need a session. */
export function UserBadge() {
  const state = use(SessionContext)?.state
  if (state?.status !== 'authenticated') return null

  const { numero, titular } = state.session
  return (
    <div className={styles.badge}>
      <div className={styles.text}>
        <p className={styles.name}>{titular}</p>
        <p className={styles.account}>Conta {numero}</p>
      </div>
      <span aria-hidden="true" className={styles.initials}>
        {initials(titular)}
      </span>
    </div>
  )
}

/** First letters of the first and last names. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/)
  const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return chosen.map((word) => [...word][0]?.toLocaleUpperCase('pt-BR')).join('')
}
