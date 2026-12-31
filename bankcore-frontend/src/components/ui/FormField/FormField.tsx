import { useId, useMemo, type ReactNode } from 'react'
import { FormFieldContext } from './formFieldContext'
import styles from './FormField.module.css'

type FormFieldProps = {
  label: string
  hint?: string
  /** Replaces the hint and marks the control as invalid. */
  error?: string
  /** A single control that reads useFormFieldControl, such as Input. */
  children: ReactNode
}

export function FormField({ label, hint, error, children }: FormFieldProps) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error || hint
  const hasMessage = Boolean(message)
  const isInvalid = Boolean(error)

  const control = useMemo(
    () => ({
      id,
      'aria-describedby': hasMessage ? messageId : undefined,
      'aria-invalid': isInvalid ? (true as const) : undefined,
    }),
    [id, messageId, hasMessage, isInvalid],
  )

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <FormFieldContext value={control}>{children}</FormFieldContext>
      {message && (
        <p id={messageId} className={error ? styles.error : styles.hint}>
          {message}
        </p>
      )}
    </div>
  )
}
