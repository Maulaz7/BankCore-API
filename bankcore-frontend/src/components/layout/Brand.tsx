import { Landmark } from 'lucide-react'
import styles from './Brand.module.css'

export function Brand() {
  return (
    <span className={styles.brand}>
      <Landmark size={24} aria-hidden="true" className={styles.icon} />
      <span className={styles.name}>BankCore</span>
    </span>
  )
}
