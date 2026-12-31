import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './Alert.module.css'

type AlertProps = {
  tone?: 'danger' | 'warning'
  children: ReactNode
}

export function Alert({ tone = 'danger', children }: AlertProps) {
  return (
    <div role="alert" className={cx(styles.alert, styles[tone])}>
      <TriangleAlert size={18} aria-hidden="true" className={styles.icon} />
      <p>{children}</p>
    </div>
  )
}
