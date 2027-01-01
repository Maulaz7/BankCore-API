import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { CurrencyInput } from '@/components/ui/CurrencyInput/CurrencyInput'
import { FormField } from '@/components/ui/FormField/FormField'
import { Input } from '@/components/ui/Input/Input'
import { Modal } from '@/components/ui/Modal/Modal'
import { useToast } from '@/components/ui/Toast/toastContext'
import { useOperation } from '@/hooks/useOperation'
import type { ApiError } from '@/services/apiError'
import { formatMiles } from '@/utils/miles'
import { centsToDecimal, decimalToCents, formatCurrency } from '@/utils/money'
import styles from './CardOperationDialog.module.css'
import { payBill, purchase } from './cardService'
import type { CreditCard, Purchase } from './types'

type DialogProps = {
  accountNumber: number
  card: CreditCard
  onClose: () => void
  onSuccess: () => void
}

/** Stands in for a store: there is no real purchase. */
export function PurchaseDialog({ accountNumber, card, onClose, onSuccess }: DialogProps) {
  const toast = useToast()
  const storeRef = useRef<HTMLInputElement>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const [store, setStore] = useState('')
  const [cents, setCents] = useState(0)
  const [errors, setErrors] = useState<{ store?: string; amount?: string }>({})
  const operation = useOperation((request: Purchase, key) => purchase(accountNumber, request, key))

  useEffect(() => storeRef.current?.focus(), [])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const invalid = {
      store: store.trim().length < 2 ? 'Informe o estabelecimento.' : undefined,
      amount: cents === 0 ? 'Informe um valor maior que zero.' : undefined,
    }
    setErrors(invalid)
    if (invalid.store) return storeRef.current?.focus()
    if (invalid.amount) return amountRef.current?.focus()

    const request = { estabelecimento: store.trim(), valor: centsToDecimal(cents) }
    void operation.submit(request, ({ descricao, valor, milhas }) => {
      const reward = milhas > 0 ? ` Você ganhou ${formatMiles(milhas)}.` : ''
      toast.success(`Compra de ${formatCurrency(valor)} em ${descricao} realizada.${reward}`)
      onSuccess()
      onClose()
    })
  }

  return (
    <Modal title="Simular compra" busy={operation.isSubmitting} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className={styles.form}>
        <OperationError error={operation.error} />
        <p className={styles.note}>Suas compras rendem milhas no BankCore Travel.</p>
        <FormField label="Estabelecimento" error={errors.store}>
          <Input
            ref={storeRef}
            autoComplete="off"
            maxLength={60}
            readOnly={operation.isSubmitting}
            value={store}
            onChange={(event) => {
              setStore(event.target.value)
              setErrors({ ...errors, store: undefined })
            }}
          />
        </FormField>
        <FormField
          label="Valor"
          hint={`Limite disponível: ${formatCurrency(card.disponivel)}`}
          error={errors.amount}
        >
          <CurrencyInput
            ref={amountRef}
            cents={cents}
            readOnly={operation.isSubmitting}
            onCentsChange={(value) => {
              setCents(value)
              setErrors({ ...errors, amount: undefined })
            }}
          />
        </FormField>
        <Button type="submit" fullWidth loading={operation.isSubmitting}>
          Comprar
        </Button>
      </form>
    </Modal>
  )
}

/** Suggests the whole bill, but accepts part of it. */
export function PayBillDialog({ accountNumber, card, onClose, onSuccess }: DialogProps) {
  const toast = useToast()
  const amountRef = useRef<HTMLInputElement>(null)
  const [cents, setCents] = useState(decimalToCents(card.fatura))
  const [error, setError] = useState<string>()
  const operation = useOperation((valor: string, key) => payBill(accountNumber, valor, key))

  useEffect(() => amountRef.current?.focus(), [])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (cents === 0) {
      setError('Informe um valor maior que zero.')
      amountRef.current?.focus()
      return
    }
    void operation.submit(centsToDecimal(cents), ({ valor }) => {
      toast.success(`Pagamento de ${formatCurrency(valor)} realizado.`)
      onSuccess()
      onClose()
    })
  }

  return (
    <Modal title="Pagar fatura" busy={operation.isSubmitting} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className={styles.form}>
        <OperationError error={operation.error} />
        <p className={styles.note}>O valor sai do saldo da sua conta.</p>
        <FormField
          label="Valor"
          hint={`Fatura atual: ${formatCurrency(card.fatura)}`}
          error={error}
        >
          <CurrencyInput
            ref={amountRef}
            cents={cents}
            readOnly={operation.isSubmitting}
            onCentsChange={(value) => {
              setCents(value)
              setError(undefined)
            }}
          />
        </FormField>
        <Button type="submit" fullWidth loading={operation.isSubmitting}>
          Pagar
        </Button>
      </form>
    </Modal>
  )
}

function OperationError({ error }: { error?: ApiError }) {
  if (!error) return null
  return <Alert tone={error.outcomeUnknown ? 'warning' : 'danger'}>{error.message}</Alert>
}
