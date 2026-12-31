import { ChevronDown } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useFormFieldControl } from '@/components/ui/FormField/formFieldContext'
import styles from './Select.module.css'

export function Select(props: Omit<ComponentProps<'select'>, 'className'>) {
  const control = useFormFieldControl()

  return (
    <div className={styles.wrapper}>
      <select {...control} {...props} className={styles.select} />
      <ChevronDown size={18} aria-hidden="true" className={styles.icon} />
    </div>
  )
}
