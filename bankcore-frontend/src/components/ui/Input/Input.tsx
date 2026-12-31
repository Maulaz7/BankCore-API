import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { useFormFieldControl } from '@/components/ui/FormField/formFieldContext'
import { cx } from '@/utils/cx'
import styles from './Input.module.css'

type InputProps = ComponentProps<'input'> & {
  icon?: LucideIcon
  /** A control at the end of the field, up to the size of an IconButton. */
  trailing?: ReactNode
}

export function Input({ icon: Icon, trailing, className, ...props }: InputProps) {
  const control = useFormFieldControl()

  return (
    <div className={cx(styles.wrapper, className)}>
      {Icon && <Icon size={18} aria-hidden="true" className={styles.icon} />}
      <input
        {...control}
        {...props}
        className={cx(styles.input, Icon && styles.withIcon, Boolean(trailing) && styles.withTrailing)}
      />
      {trailing && <div className={styles.trailing}>{trailing}</div>}
    </div>
  )
}
