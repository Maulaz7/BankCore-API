import type { LucideIcon } from 'lucide-react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '@/utils/cx'
import styles from './Button.module.css'

type ButtonLinkProps = LinkProps & {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md'
  icon?: LucideIcon
}

/** Navigation that looks like a Button. Use Button for actions. */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link {...props} className={cx(styles.button, styles[variant], styles[size], className)}>
      {Icon && <Icon size={18} aria-hidden="true" />}
      {children}
    </Link>
  )
}
