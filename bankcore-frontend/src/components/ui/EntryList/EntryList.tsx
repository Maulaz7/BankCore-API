import type { LucideIcon } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import type { useQuery } from '@/hooks/useQuery'
import type { Page } from '@/services/types'
import { cx } from '@/utils/cx'
import { formatDateTime } from '@/utils/date'
import styles from './EntryList.module.css'

type Entry = {
  icon: LucideIcon
  description: string
  /** ISO 8601. */
  date: string
  /** Ready to show, with its sign. */
  amount: string
  /** In favor of the customer. */
  isCredit: boolean
}

type EntryListProps<T> = {
  entries: ReturnType<typeof useQuery<Page<T>>>
  toEntry: (item: T) => Entry
  /** Rows shown while loading. Match the page size to avoid layout shifts. */
  skeletonRows: number
  loadingLabel: string
  errorTitle: string
  empty: { icon: LucideIcon; title: string; description: string }
}

/** Dated amounts, such as a statement or a card bill. */
export function EntryList<T extends { id: string }>({
  entries,
  toEntry,
  skeletonRows,
  loadingLabel,
  errorTitle,
  empty,
}: EntryListProps<T>) {
  if (entries.status === 'loading') {
    return (
      <div role="status">
        <span className="visually-hidden">{loadingLabel}</span>
        {Array.from({ length: skeletonRows }, (_, index) => (
          <div key={index} className={styles.skeletonRow}>
            <Skeleton width="60%" />
            <Skeleton width="5rem" />
          </div>
        ))}
      </div>
    )
  }

  if (entries.status === 'error') {
    return (
      <ErrorState
        title={errorTitle}
        description={entries.error.message}
        onRetry={entries.reload}
      />
    )
  }

  const { itens } = entries.data
  if (itens.length === 0) return <EmptyState {...empty} />

  return (
    // Safari drops the list semantics of a styled list unless the role is explicit
    <ul role="list" className={styles.list}>
      {itens.map((item) => {
        const { icon: Icon, description, date, amount, isCredit } = toEntry(item)
        return (
          <li key={item.id} className={styles.item}>
            <span className={cx(styles.icon, isCredit && styles.credit)}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <div className={styles.details}>
              <p className={styles.description}>{description}</p>
              <time dateTime={date} className={styles.date}>
                {formatDateTime(date)}
              </time>
            </div>
            <p className={cx(styles.amount, isCredit && styles.credit)}>{amount}</p>
          </li>
        )
      })}
    </ul>
  )
}
