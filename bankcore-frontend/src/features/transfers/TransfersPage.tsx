import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card/Card'
import { useToast } from '@/components/ui/Toast/toastContext'
import type { AccountHolder } from '@/features/accounts/types'
import { useAccount } from '@/features/accounts/useAccount'
import { useBalanceHidden } from '@/features/accounts/useBalanceHidden'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { useOperation } from '@/hooks/useOperation'
import { centsToDecimal, formatCurrency } from '@/utils/money'
import { TransferConfirmation } from './TransferConfirmation'
import { TransferForm, type TransferDraft } from './TransferForm'
import styles from './Transfers.module.css'
import { transfer } from './transferService'

const emptyDraft: TransferDraft = { destination: '', cents: 0 }

export function TransfersPage() {
  const accountNumber = useCurrentAccountNumber()
  const account = useAccount(accountNumber)
  const [isBalanceHidden] = useBalanceHidden()
  const toast = useToast()
  // Kept here so that going back a step does not lose the key of an unconfirmed attempt
  const operation = useOperation(transfer)
  const [draft, setDraft] = useState(emptyDraft)
  /** Set once the recipient is known, which moves on to the confirmation. */
  const [recipient, setRecipient] = useState<AccountHolder>()
  const [hasChangedStep, setHasChangedStep] = useState(false)

  const goTo = (next: AccountHolder | undefined) => {
    setRecipient(next)
    setHasChangedStep(true)
  }

  const confirm = (to: AccountHolder) => {
    const request = {
      contaOrigem: accountNumber,
      contaDestino: to.numero,
      valor: centsToDecimal(draft.cents),
    }
    void operation.submit(request, ({ valor }) => {
      toast.success(`Transferência de ${formatCurrency(valor)} para ${to.titular} realizada.`)
      setDraft(emptyDraft)
      goTo(undefined)
      account.reload()
    })
  }

  const amountHint =
    account.status === 'success' && !isBalanceHidden
      ? `Saldo disponível: ${formatCurrency(account.data.saldo)}`
      : undefined

  return (
    <>
      <PageHeader title="Transferências" description="Envie dinheiro para outra conta." />
      <Card
        title={recipient ? 'Confirmar transferência' : 'Nova transferência'}
        className={styles.card}
      >
        {recipient ? (
          <TransferConfirmation
            sourceAccount={accountNumber}
            recipient={recipient}
            amount={centsToDecimal(draft.cents)}
            isSubmitting={operation.isSubmitting}
            error={operation.error}
            onBack={() => {
              operation.clearError()
              goTo(undefined)
            }}
            onConfirm={() => confirm(recipient)}
          />
        ) : (
          <TransferForm
            sourceAccount={accountNumber}
            draft={draft}
            amountHint={amountHint}
            focusOnMount={hasChangedStep}
            onDraftChange={setDraft}
            onContinue={goTo}
          />
        )}
      </Card>
    </>
  )
}
