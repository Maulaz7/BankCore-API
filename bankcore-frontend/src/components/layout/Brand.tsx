import { Landmark } from 'lucide-react'
import { Badge } from '@/components/ui/Badge/Badge'
import { isDemo } from '@/config/demo'
import styles from './Brand.module.css'

export function Brand() {
  return (
    <span className={styles.brand}>
      <Landmark size={24} aria-hidden="true" className={styles.icon} />
      <span className={styles.name}>BankCore</span>
      {isDemo && (
        <span className={styles.badge}>
          <Badge tone="info">Demo</Badge>
        </span>
      )}
    </span>
  )
}
