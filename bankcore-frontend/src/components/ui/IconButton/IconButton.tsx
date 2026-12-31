import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cx } from '@/utils/cx'
import styles from './IconButton.module.css'

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label' | 'children'> & {
  icon: LucideIcon
  /** Accessible name. Required because the button has no visible text. */
  label: string
}

export function IconButton({
  icon: Icon,
  label,
  type = 'button',
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      title={label}
      {...props}
      type={type}
      aria-label={label}
      className={cx(styles.iconButton, className)}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  )
}
