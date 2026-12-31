import type { ReactNode } from 'react'
import styles from './PageHeader.module.css'

type PageHeaderProps = {
  title: string
  description?: string
  action?: ReactNode
}

/** Page heading. Also sets the browser tab title. */
export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className={styles.pageHeader}>
      <title>{`${title} | BankCore`}</title>
      <div>
        <h1 tabIndex={-1} className={styles.title}>
          {title}
        </h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {action}
    </div>
  )
}
