import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { CurrencyInput } from '@/components/ui/CurrencyInput/CurrencyInput'
import { FormField } from '@/components/ui/FormField/FormField'
import { Modal } from '@/components/ui/Modal/Modal'
import { useToast } from '@/components/ui/Toast/toastContext'
import { useOperation } from '@/hooks/useOperation'
import { centsToDecimal, formatCurrency } from '@/utils/money'
import styles from './OperationDialog.module.css'
import { deposit, withdraw } from './transactionService'

export type OperationKind = 'deposit' | 'withdraw'

const operations = {
  deposit: { title: 'Depositar', name: 'Depósito', run: deposit },
  withdraw: { title: 'Sacar', name: 'Saque', run: withdraw },
}

type OperationDialogProps = {
  kind: OperationKind
  accountNumber: number
  onClose: () => void
  onSuccess: () => void
}

export function OperationDialog({
  kind,
  accountNumber,
  onClose,
  onSuccess,
}: OperationDialogProps) {
  const { title, name, run } = operations[kind]
  const toast = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [cents, setCents] = useState(0)
  const [amountError, setAmountError] = useState<string>()
  const operation = useOperation((valor: string, key) => run(accountNumber, valor, key))

  useEffect(() => inputRef.current?.focus(), [])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (cents === 0) {
      setAmountError('Informe um valor maior que zero.')
      inputRef.current?.focus()
      return
    }

    void operation.submit(centsToDecimal(cents), ({ valor }) => {
      toast.success(`${name} de ${formatCurrency(valor)} realizado.`)
      onSuccess()
      onClose()
    })
  }

  return (
    <Modal title={title} busy={operation.isSubmitting} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className={styles.form}>
        {operation.error && (
          <Alert tone={operation.error.outcomeUnknown ? 'warning' : 'danger'}>
            {operation.error.message}
          </Alert>
        )}
        <FormField label="Valor" error={amountError}>
          <CurrencyInput
            ref={inputRef}
            cents={cents}
            readOnly={operation.isSubmitting}
            onCentsChange={(value) => {
              setCents(value)
              setAmountError(undefined)
            }}
          />
        </FormField>
        <Button type="submit" fullWidth loading={operation.isSubmitting}>
          {title}
        </Button>
      </form>
    </Modal>
  )
}
