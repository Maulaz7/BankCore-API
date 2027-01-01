import { cx } from '@/utils/cx'
import styles from './SegmentedControl.module.css'

type SegmentedControlProps<T extends string> = {
  /** Read by screen readers. */
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** Short set of exclusive options, all visible, such as the period of a chart. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value: selected,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={label} className={styles.group}>
      {options.map(({ value, label: text }) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === selected}
          className={cx(styles.option, value === selected && styles.selected)}
          onClick={() => onChange(value)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}
