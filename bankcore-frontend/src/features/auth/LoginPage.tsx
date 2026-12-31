import { useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation, type Location } from 'react-router'
import { Brand } from '@/components/layout/Brand'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { FormField } from '@/components/ui/FormField/FormField'
import { Input } from '@/components/ui/Input/Input'
import { PasswordInput } from '@/components/ui/PasswordInput/PasswordInput'
import { paths } from '@/config/paths'
import { useFocusOnNavigation } from '@/hooks/useFocusOnNavigation'
import { toApiError } from '@/services/apiError'
import styles from './LoginPage.module.css'
import { useSession } from './sessionContext'

type FormErrors = {
  account?: string
  password?: string
  form?: string
}

export function LoginPage() {
  const { state, signIn } = useSession()
  const location = useLocation()
  const pageRef = useRef<HTMLElement>(null)
  const accountRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  useFocusOnNavigation(pageRef)

  if (state.status === 'authenticated') {
    // Set by RequireSession, so it is always a page of this app
    const from = (location.state as { from?: Location } | null)?.from
    return <Navigate to={from ?? paths.dashboard} replace />
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return

    const invalid: FormErrors = {
      account: Number(account) === 0 ? 'Informe o número da conta.' : undefined,
      password: password === '' ? 'Informe a senha.' : undefined,
    }
    setErrors(invalid)
    if (invalid.account) return accountRef.current?.focus()
    if (invalid.password) return passwordRef.current?.focus()

    setIsSubmitting(true)
    try {
      await signIn({ numero: Number(account), senha: password })
    } catch (reason) {
      setErrors({ form: toApiError(reason).message })
      setPassword('')
      passwordRef.current?.focus()
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasExpired = state.status === 'anonymous' && state.reason === 'expired'

  return (
    <main ref={pageRef} className={styles.page}>
      <title>Entrar | BankCore</title>
      <div className={styles.panel}>
        <Brand />
        <h1 tabIndex={-1} className={styles.title}>
          Entre na sua conta
        </h1>
        <form noValidate onSubmit={handleSubmit} className={styles.form}>
          {errors.form ? (
            <Alert>{errors.form}</Alert>
          ) : (
            hasExpired && <Alert tone="warning">Sua sessão expirou. Entre novamente.</Alert>
          )}
          <FormField label="Número da conta" error={errors.account}>
            <Input
              ref={accountRef}
              name="username"
              autoComplete="username"
              inputMode="numeric"
              maxLength={9}
              readOnly={isSubmitting}
              value={account}
              onChange={(event) => {
                setAccount(event.target.value.replace(/\D/g, ''))
                setErrors({ ...errors, account: undefined })
              }}
            />
          </FormField>
          <FormField label="Senha" error={errors.password}>
            <PasswordInput
              ref={passwordRef}
              name="password"
              autoComplete="current-password"
              readOnly={isSubmitting}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setErrors({ ...errors, password: undefined })
              }}
            />
          </FormField>
          <Button type="submit" fullWidth loading={isSubmitting}>
            Entrar
          </Button>
        </form>
      </div>
    </main>
  )
}
