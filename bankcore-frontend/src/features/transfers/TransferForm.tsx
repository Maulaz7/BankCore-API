import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { CurrencyInput } from '@/components/ui/CurrencyInput/CurrencyInput'
import { FormField } from '@/components/ui/FormField/FormField'
import { Input } from '@/components/ui/Input/Input'
import { getAccountHolder } from '@/features/accounts/accountService'
import type { AccountHolder } from '@/features/accounts/types'
import { toApiError } from '@/services/apiError'
import styles from './Transfers.module.css'

export type TransferDraft = {
  /** Digits typed by the user. */
  destination: string
  cents: number
}

type TransferFormProps = {
  sourceAccount: number
  draft: TransferDraft
  /** Shown below the amount, such as the available balance. */
  amountHint?: string
  /** Set when the form replaces another step, so keyboard focus is not lost. */
  focusOnMount: boolean
  onDraftChange: (draft: TransferDraft) => void
  onContinue: (recipient: AccountHolder) => void
}

type FormErrors = {
  destination?: string
  amount?: string
  form?: string
}

export function TransferForm({
  sourceAccount,
  draft,
  amountHint,
  focusOnMount,
  onDraftChange,
  onContinue,
}: TransferFormProps) {
  const destinationRef = useRef<HTMLInputElement>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [isChecking, setIsChecking] = useState(false)

  useEffect(() => {
    if (focusOnMount) destinationRef.current?.focus()
  }, [focusOnMount])

  const showErrors = (next: FormErrors) => {
    setErrors(next)
    if (next.destination) destinationRef.current?.focus()
    else if (next.amount) amountRef.current?.focus()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const invalid = validate(draft, sourceAccount)
    showErrors(invalid)
    if (invalid.destination || invalid.amount) return

    setIsChecking(true)
    try {
      onContinue(await getAccountHolder(Number(draft.destination)))
    } catch (reason) {
      const { status, message } = toApiError(reason)
      showErrors(status === 404 ? { destination: message } : { form: message })
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className={styles.form}>
      {errors.form && <Alert>{errors.form}</Alert>}
      <FormField label="Conta de destino" error={errors.destination}>
        <Input
          ref={destinationRef}
          inputMode="numeric"
          autoComplete="off"
          maxLength={9}
          readOnly={isChecking}
          value={draft.destination}
          onChange={(event) => {
            onDraftChange({ ...draft, destination: event.target.value.replace(/\D/g, '') })
            setErrors({ ...errors, destination: undefined })
          }}
        />
      </FormField>
      <FormField label="Valor" hint={amountHint} error={errors.amount}>
        <CurrencyInput
          ref={amountRef}
          readOnly={isChecking}
          cents={draft.cents}
          onCentsChange={(cents) => {
            onDraftChange({ ...draft, cents })
            setErrors({ ...errors, amount: undefined })
          }}
        />
      </FormField>
      <div className={styles.actions}>
        <Button type="submit" loading={isChecking}>
          Continuar
        </Button>
      </div>
    </form>
  )
}

function validate({ destination, cents }: TransferDraft, sourceAccount: number): FormErrors {
  const errors: FormErrors = {}
  if (Number(destination) === 0) errors.destination = 'Informe o número da conta.'
  else if (Number(destination) === sourceAccount) {
    errors.destination = 'Informe uma conta diferente da sua.'
  }
  if (cents === 0) errors.amount = 'Informe um valor maior que zero.'
  return errors
}
