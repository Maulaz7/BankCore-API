import { UserPanel } from '@/features/auth/UserPanel'
import { Brand } from './Brand'
import { MainNav } from './MainNav'
import styles from './Sidebar.module.css'

/** Full on desktop, icons only on tablet, hidden on mobile (see MobileMenu). */
export function Sidebar() {
  return (
    <header className={styles.sidebar}>
      <div className={styles.brand}>
        <Brand />
      </div>
      <div className={styles.nav}>
        <MainNav />
      </div>
      <UserPanel />
    </header>
  )
}
