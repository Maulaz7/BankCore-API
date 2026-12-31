import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './Card.module.css'

type CardProps = {
  title?: string
  /** Shown before the title. */
  icon?: LucideIcon
  /** Shown beside the title, such as a link or a button. */
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({ title, icon: Icon, action, className, children }: CardProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={title ? titleId : undefined} className={cx(styles.card, className)}>
      {(title || action) && (
        <header className={styles.header}>
          {title && (
            <h2 id={titleId} className={styles.title}>
              {Icon && <Icon size={20} aria-hidden="true" className={styles.icon} />}
              {title}
            </h2>
          )}
          {action && <div className={styles.action}>{action}</div>}
        </header>
      )}
      {children}
    </section>
  )
}
