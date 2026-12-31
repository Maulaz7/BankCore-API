import { useId, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './Card.module.css'

type CardProps = {
  title?: string
  /** Shown beside the title, such as a link or a button. */
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({ title, action, className, children }: CardProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={title ? titleId : undefined} className={cx(styles.card, className)}>
      {(title || action) && (
        <header className={styles.header}>
          {title && (
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
          )}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
