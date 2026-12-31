import { useId } from 'react'
import { decimalToCents, formatCurrency } from '@/utils/money'
import styles from './LimitMeter.module.css'
import type { CreditCard } from './types'

/** How much of the limit the bill takes. */
export function LimitMeter({ card }: { card: CreditCard }) {
  const labelId = useId()
  const used = (decimalToCents(card.fatura) / decimalToCents(card.limite)) * 100

  return (
    <div className={styles.meter}>
      <div
        role="meter"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(used)}
        aria-valuetext={`${Math.round(used)}% usado`}
        className={styles.track}
      >
        <div className={styles.fill} style={{ width: `${used}%` }} />
      </div>
      <p id={labelId} className={styles.label}>
        Disponível: <strong>{formatCurrency(card.disponivel)}</strong> de{' '}
        {formatCurrency(card.limite)}
      </p>
    </div>
  )
}
