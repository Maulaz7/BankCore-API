import { useEffect, useRef } from 'react'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { Modal } from '@/components/ui/Modal/Modal'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { useOperation } from '@/hooks/useOperation'
import { formatMiles } from '@/utils/miles'
import { DemoDataNotice } from './DemoDataNotice'
import styles from './RedeemDialog.module.css'
import { redeemPackage } from './travelService'
import type { TravelPackage } from './types'

type RedeemDialogProps = {
  travelPackage: TravelPackage
  balance: number
  onClose: () => void
  onSuccess: () => void
}

/** Spends miles only: the balance in reais never changes. */
export function RedeemDialog({ travelPackage, balance, onClose, onSuccess }: RedeemDialogProps) {
  const { slug, city, country, miles, nights, hotelStars, airline } = travelPackage
  const accountNumber = useCurrentAccountNumber()
  const summaryRef = useRef<HTMLDivElement>(null)
  const operation = useOperation((chosen: string, key) => redeemPackage(accountNumber, chosen, key))

  const isDone = useRef(false)

  // Focus the summary, not the button: a repeated Enter must not confirm the redemption
  useEffect(() => summaryRef.current?.focus(), [])

  const handleConfirm = () => {
    // The dialog stays open for a moment after the redemption: a double click must not repeat it
    if (isDone.current) return
    void operation.submit(slug, () => {
      isDone.current = true
      onSuccess()
    })
  }

  const rows = [
    { name: 'Destino', value: `${city}, ${country}` },
    { name: 'Pacote', value: `${nights} noites em hotel ${hotelStars} estrelas` },
    { name: 'Companhia aérea fictícia', value: airline },
    { name: 'Saldo atual', value: formatMiles(balance) },
    { name: 'Resgate', value: `-${formatMiles(miles)}` },
    { name: 'Saldo depois do resgate', value: formatMiles(balance - miles) },
  ]

  return (
    <Modal title="Confirmar resgate" busy={operation.isSubmitting} onClose={onClose}>
      <div className={styles.content}>
        <div
          ref={summaryRef}
          role="group"
          aria-label="Confira os dados do resgate"
          tabIndex={-1}
          className={styles.focusTarget}
        >
          <dl className={styles.summary}>
            {rows.map(({ name, value }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <DemoDataNotice />
        {operation.error && <Alert>{operation.error.message}</Alert>}
        <div className={styles.actions}>
          <Button loading={operation.isSubmitting} onClick={handleConfirm}>
            Confirmar resgate
          </Button>
          <Button variant="secondary" disabled={operation.isSubmitting} onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </Modal>
  )
}
