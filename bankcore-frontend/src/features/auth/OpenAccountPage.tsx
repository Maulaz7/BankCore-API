import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { FormField } from '@/components/ui/FormField/FormField'
import { Input } from '@/components/ui/Input/Input'
import { PasswordInput } from '@/components/ui/PasswordInput/PasswordInput'
import { paths } from '@/config/paths'
import { openAccount } from '@/features/accounts/accountService'
import type { AccountHolder } from '@/features/accounts/types'
import { toApiError } from '@/services/apiError'
import { AuthPage } from './AuthPage'
import styles from './AuthPage.module.css'
import { isNewPasswordError, PASSWORD_HINT, validateNewPassword } from './newPassword'
import { useSession } from './sessionContext'

type FormErrors = {
  name?: string
  password?: string
  confirmation?: string
  form?: string
}

export function OpenAccountPage() {
  const { state } = useSession()
  const [opened, setOpened] = useState<AccountHolder>()

  if (state.status === 'authenticated') return <Navigate to={paths.dashboard} replace />

  return opened ? (
    <AuthPage title="Conta aberta" heading="Sua conta foi aberta">
      <OpenedAccount account={opened} />
    </AuthPage>
  ) : (
    <AuthPage title="Abrir conta" heading="Abra sua conta">
      <OpenAccountForm onOpened={setOpened} />
      <p className={styles.alternative}>
        Já tem conta? <Link to={paths.login}>Entrar</Link>
      </p>
    </AuthPage>
  )
}

function OpenedAccount({ account }: { account: AccountHolder }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Número da sua conta"
      tabIndex={-1}
      className={styles.opened}
    >
      <p>{account.titular}, este é o número da sua conta:</p>
      <p className={styles.number}>{account.numero}</p>
      <Alert tone="warning">
        Anote o número e guarde sua senha. Você precisa dos dois para entrar, e ainda não é possível
        recuperá-los.
      </Alert>
      <ButtonLink to={paths.login} state={{ account: account.numero }}>
        Entrar na conta
      </ButtonLink>
    </div>
  )
}

function OpenAccountForm({ onOpened }: { onOpened: (account: AccountHolder) => void }) {
  const nameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmationRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const showErrors = (next: FormErrors) => {
    setErrors(next)
    if (next.name) nameRef.current?.focus()
    else if (next.password) passwordRef.current?.focus()
    else if (next.confirmation) confirmationRef.current?.focus()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return

    const invalid: FormErrors = {
      name: name.trim() === '' ? 'Informe seu nome completo.' : undefined,
      ...validateNewPassword(password, confirmation),
    }
    showErrors(invalid)
    if (invalid.name || invalid.password || invalid.confirmation) return

    setIsSubmitting(true)
    try {
      onOpened(await openAccount({ titular: name, senha: password }))
    } catch (reason) {
      const error = toApiError(reason)
      if (error.code === 'NOME_INVALIDO') showErrors({ name: error.message })
      else if (isNewPasswordError(error)) showErrors({ password: error.message })
      else showErrors({ form: error.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className={styles.form}>
      {errors.form && <Alert>{errors.form}</Alert>}
      <FormField label="Nome completo" error={errors.name}>
        <Input
          ref={nameRef}
          name="name"
          autoComplete="name"
          maxLength={120}
          readOnly={isSubmitting}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setErrors({ ...errors, name: undefined })
          }}
        />
      </FormField>
      <FormField label="Senha" hint={PASSWORD_HINT} error={errors.password}>
        <PasswordInput
          ref={passwordRef}
          name="new-password"
          autoComplete="new-password"
          readOnly={isSubmitting}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setErrors({ ...errors, password: undefined })
          }}
        />
      </FormField>
      <FormField label="Confirme a senha" error={errors.confirmation}>
        <PasswordInput
          ref={confirmationRef}
          name="confirm-password"
          autoComplete="new-password"
          readOnly={isSubmitting}
          value={confirmation}
          onChange={(event) => {
            setConfirmation(event.target.value)
            setErrors({ ...errors, confirmation: undefined })
          }}
        />
      </FormField>
      <Button type="submit" fullWidth loading={isSubmitting}>
        Abrir conta
      </Button>
    </form>
  )
}
