import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { cx } from '@/utils/cx'
import { formatDateTime } from '@/utils/date'
import { formatCurrency } from '@/utils/money'
import { isCredit } from './isCredit'
import styles from './TransactionItem.module.css'
import type { Transaction } from './types'

type TransactionItemProps = {
  transaction: Transaction
}

export function TransactionItem({ transaction }: TransactionItemProps) {
  const { tipo, descricao, valor, data } = transaction
  const credit = isCredit(tipo)
  const Icon = credit ? ArrowDownLeft : ArrowUpRight

  return (
    <li className={styles.item}>
      <span className={cx(styles.icon, credit && styles.credit)}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <div className={styles.details}>
        <p className={styles.description}>{descricao}</p>
        <time dateTime={data} className={styles.date}>
          {formatDateTime(data)}
        </time>
      </div>
      <p className={cx(styles.amount, credit && styles.credit)}>
        {credit ? '+' : '-'}
        {formatCurrency(valor)}
      </p>
    </li>
  )
}
