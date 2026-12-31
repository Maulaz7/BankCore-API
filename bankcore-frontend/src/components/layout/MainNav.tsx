import { ArrowLeftRight, ChartNoAxesCombined, CreditCard, LayoutDashboard, ReceiptText } from 'lucide-react'
import { NavLink } from 'react-router'
import { paths } from '@/config/paths'
import { cx } from '@/utils/cx'
import styles from './MainNav.module.css'

const items = [
  { to: paths.dashboard, label: 'Dashboard', icon: LayoutDashboard },
  { to: paths.transfers, label: 'Transferências', icon: ArrowLeftRight },
  { to: paths.card, label: 'Cartão', icon: CreditCard },
  { to: paths.stocks, label: 'Bolsa', icon: ChartNoAxesCombined },
  { to: paths.statement, label: 'Extrato', icon: ReceiptText },
]

type MainNavProps = {
  onNavigate?: () => void
}

export function MainNav({ onNavigate }: MainNavProps) {
  return (
    <nav aria-label="Principal">
      <ul className={styles.list}>
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === paths.dashboard}
              title={label}
              onClick={onNavigate}
              className={({ isActive }) => cx(styles.link, isActive && styles.active)}
            >
              <Icon size={20} aria-hidden="true" className={styles.icon} />
              <span className={styles.label}>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
