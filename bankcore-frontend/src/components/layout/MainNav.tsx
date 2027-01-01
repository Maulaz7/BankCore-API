import {
  ArrowLeftRight,
  ChartNoAxesCombined,
  CreditCard,
  Gift,
  LayoutDashboard,
  Plane,
  ReceiptText,
  type LucideIcon,
} from 'lucide-react'
import { useId } from 'react'
import { NavLink } from 'react-router'
import { paths } from '@/config/paths'
import { cx } from '@/utils/cx'
import styles from './MainNav.module.css'

type NavItem = { to: string; label: string; icon: LucideIcon }

const mainItems: NavItem[] = [
  { to: paths.dashboard, label: 'Dashboard', icon: LayoutDashboard },
  { to: paths.transfers, label: 'Transferências', icon: ArrowLeftRight },
  { to: paths.card, label: 'Cartão', icon: CreditCard },
  { to: paths.stocks, label: 'Bolsa', icon: ChartNoAxesCombined },
  { to: paths.statement, label: 'Extrato', icon: ReceiptText },
]

const experienceItems: NavItem[] = [
  { to: paths.travel, label: 'BankCore Travel', icon: Plane },
  { to: paths.rewards, label: 'Minhas Recompensas', icon: Gift },
]

type MainNavProps = {
  onNavigate?: () => void
}

export function MainNav({ onNavigate }: MainNavProps) {
  // The sidebar and the mobile menu are on the page at the same time
  const experiencesId = useId()

  return (
    <nav aria-label="Principal">
      <ul className={styles.list}>
        {mainItems.map((item) => (
          <Item key={item.to} {...item} onNavigate={onNavigate} />
        ))}
      </ul>
      <div className={styles.section}>
        <p id={experiencesId} className={styles.sectionTitle}>
          Experiências
        </p>
        <ul aria-labelledby={experiencesId} className={styles.list}>
          {experienceItems.map((item) => (
            <Item key={item.to} {...item} onNavigate={onNavigate} />
          ))}
        </ul>
      </div>
    </nav>
  )
}

function Item({ to, label, icon: Icon, onNavigate }: NavItem & MainNavProps) {
  return (
    <li>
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
  )
}
