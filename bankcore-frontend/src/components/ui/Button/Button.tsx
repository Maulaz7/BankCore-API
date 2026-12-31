import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cx } from '@/utils/cx'
import styles from './Button.module.css'

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  icon?: LucideIcon
  /**
   * Shows a spinner and blocks clicks, so an operation is not sent twice.
   * Not `disabled`, which would drop keyboard focus in the middle of the operation.
   */
  loading?: boolean
  fullWidth?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  fullWidth = false,
  type = 'button',
  disabled,
  'aria-disabled': ariaDisabled,
  className,
  onClick,
  children,
  ...props
}: ButtonProps) {
  // Blocks clicks but, unlike `disabled`, keeps the focus
  const isInactive = loading || ariaDisabled === true || ariaDisabled === 'true'
  const Icon = loading ? LoaderCircle : icon

  return (
    <button
      {...props}
      type={type}
      disabled={disabled}
      aria-disabled={isInactive || undefined}
      aria-busy={loading || undefined}
      onClick={(event) => {
        // Also stops the form submission, including the one started by Enter
        if (isInactive) event.preventDefault()
        else onClick?.(event)
      }}
      className={cx(
        styles.button,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        className,
      )}
    >
      {Icon && (
        <Icon size={18} aria-hidden="true" className={cx(loading && styles.spinner)} />
      )}
      {children}
    </button>
  )
}
