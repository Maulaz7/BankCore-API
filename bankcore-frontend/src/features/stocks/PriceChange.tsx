import { ArrowDown, ArrowUp } from 'lucide-react'
import { cx } from '@/utils/cx'
import { formatPercent } from '@/utils/percent'
import styles from './PriceChange.module.css'

/** The sign and the arrow repeat what the color says. */
export function PriceChange({ percent }: { percent: number }) {
  const Icon = percent > 0 ? ArrowUp : ArrowDown
  return (
    <span className={cx(styles.change, percent > 0 && styles.up, percent < 0 && styles.down)}>
      {percent !== 0 && <Icon size={14} aria-hidden="true" />}
      {formatPercent(percent)}
    </span>
  )
}
