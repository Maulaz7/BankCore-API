import { useEffect, useRef } from 'react'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import type { AccountHolder } from '@/features/accounts/types'
import type { ApiError } from '@/services/apiError'
import { formatCurrency } from '@/utils/money'
import styles from './Transfers.module.css'

type TransferConfirmationProps = {
  sourceAccount: number
  recipient: AccountHolder
  /** Decimal string. */
  amount: string
  isSubmitting: boolean
  error?: ApiError
  onBack: () => void
  onConfirm: () => void
}

export function TransferConfirmation({
  sourceAccount,
  recipient,
  amount,
  isSubmitting,
  error,
  onBack,
  onConfirm,
}: TransferConfirmationProps) {
  const ref = useRef<HTMLDivElement>(null)

  // Focus the summary, not the button: a repeated Enter must not confirm the transfer
  useEffect(() => ref.current?.focus(), [])

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Confirme os dados da transferência"
      tabIndex={-1}
      className={styles.confirmation}
    >
      <p>Confira os dados antes de enviar.</p>
      <dl className={styles.summary}>
        <div>
          <dt>Valor</dt>
          <dd className={styles.amount}>{formatCurrency(amount)}</dd>
        </div>
        <div>
          <dt>Para</dt>
          <dd>
            {recipient.titular} · Conta {recipient.numero}
          </dd>
        </div>
        <div>
          <dt>Da conta</dt>
          <dd>{sourceAccount}</dd>
        </div>
      </dl>
      {error && (
        <Alert tone={error.outcomeUnknown ? 'warning' : 'danger'}>{error.message}</Alert>
      )}
      <div className={styles.actions}>
        <Button loading={isSubmitting} onClick={onConfirm}>
          Confirmar transferência
        </Button>
        <Button variant="secondary" disabled={isSubmitting} onClick={onBack}>
          Voltar
        </Button>
      </div>
    </div>
  )
}
