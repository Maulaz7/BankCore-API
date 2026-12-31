import { useRef, useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { Card } from '@/components/ui/Card/Card'
import { FormField } from '@/components/ui/FormField/FormField'
import { PasswordInput } from '@/components/ui/PasswordInput/PasswordInput'
import { useToast } from '@/components/ui/Toast/toastContext'
import { toApiError } from '@/services/apiError'
import styles from './ChangePasswordPage.module.css'
import { isNewPasswordError, PASSWORD_HINT, validateNewPassword } from './newPassword'
import { changePassword } from './sessionService'
import { useCurrentAccountNumber } from './useCurrentAccountNumber'

type FormErrors = {
  current?: string
  password?: string
  confirmation?: string
  form?: string
}

const empty = { current: '', password: '', confirmation: '' }

export function ChangePasswordPage() {
  const accountNumber = useCurrentAccountNumber()
  const toast = useToast()
  const currentRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmationRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const change = (field: keyof typeof empty, value: string) => {
    setValues({ ...values, [field]: value })
    setErrors({ ...errors, [field]: undefined })
  }

  const showErrors = (next: FormErrors) => {
    setErrors(next)
    if (next.current) currentRef.current?.focus()
    else if (next.password) passwordRef.current?.focus()
    else if (next.confirmation) confirmationRef.current?.focus()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return

    const invalid: FormErrors = {
      current: values.current === '' ? 'Informe a senha atual.' : undefined,
      ...validateNewPassword(values.password, values.confirmation),
    }
    showErrors(invalid)
    if (invalid.current || invalid.password || invalid.confirmation) return

    setIsSubmitting(true)
    try {
      await changePassword({ senhaAtual: values.current, novaSenha: values.password })
      setValues(empty)
      toast.success('Senha alterada. As outras sessões da sua conta foram encerradas.')
    } catch (reason) {
      const error = toApiError(reason)
      if (error.code === 'SENHA_ATUAL_INCORRETA') showErrors({ current: error.message })
      else if (isNewPasswordError(error)) showErrors({ password: error.message })
      else showErrors({ form: error.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Alterar senha"
        description="As outras sessões abertas da sua conta serão encerradas."
      />
      <Card className={styles.card}>
        <form noValidate onSubmit={handleSubmit} className={styles.form}>
          {/* Tells password managers which account to update */}
          <input hidden readOnly name="username" autoComplete="username" value={accountNumber} />
          {errors.form && <Alert>{errors.form}</Alert>}
          <FormField label="Senha atual" error={errors.current}>
            <PasswordInput
              ref={currentRef}
              name="current-password"
              autoComplete="current-password"
              readOnly={isSubmitting}
              value={values.current}
              onChange={(event) => change('current', event.target.value)}
            />
          </FormField>
          <FormField label="Nova senha" hint={PASSWORD_HINT} error={errors.password}>
            <PasswordInput
              ref={passwordRef}
              name="new-password"
              autoComplete="new-password"
              readOnly={isSubmitting}
              value={values.password}
              onChange={(event) => change('password', event.target.value)}
            />
          </FormField>
          <FormField label="Confirme a nova senha" error={errors.confirmation}>
            <PasswordInput
              ref={confirmationRef}
              name="confirm-password"
              autoComplete="new-password"
              readOnly={isSubmitting}
              value={values.confirmation}
              onChange={(event) => change('confirmation', event.target.value)}
            />
          </FormField>
          <Button type="submit" loading={isSubmitting}>
            Alterar senha
          </Button>
        </form>
      </Card>
    </>
  )
}
