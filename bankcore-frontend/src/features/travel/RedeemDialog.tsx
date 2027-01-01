import { useEffect, useRef } from 'react'
import { Alert } from '@/components/ui/Alert/Alert'
import { Button } from '@/components/ui/Button/Button'
import { Modal } from '@/components/ui/Modal/Modal'
import type { ApiError } from '@/services/apiError'
import { formatMiles } from '@/utils/miles'
import { DemoDataNotice } from './DemoDataNotice'
import styles from './RedeemDialog.module.css'
import type { TravelPackage } from './types'

type RedeemDialogProps = {
  travelPackage: TravelPackage
  /** In miles, as the balance. */
  price: number
  balance: number
  isSubmitting: boolean
  error?: ApiError
  onConfirm: () => void
  onClose: () => void
}

/** Spends miles only: the balance in reais never changes. */
export function RedeemDialog({
  travelPackage,
  price,
  balance,
  isSubmitting,
  error,
  onConfirm,
  onClose,
}: RedeemDialogProps) {
  const { city, country, nights, hotelStars, airline } = travelPackage
  const summaryRef = useRef<HTMLDivElement>(null)

  // Focus the summary, not the button: a repeated Enter must not confirm the redemption
  useEffect(() => summaryRef.current?.focus(), [])

  const rows = [
    { name: 'Destino', value: `${city}, ${country}` },
    { name: 'Pacote', value: `${nights} noites em hotel ${hotelStars} estrelas` },
    { name: 'Companhia aérea fictícia', value: airline },
    { name: 'Saldo atual', value: formatMiles(balance) },
    { name: 'Resgate', value: `-${formatMiles(price)}` },
    { name: 'Saldo depois do resgate', value: formatMiles(balance - price) },
  ]

  return (
    <Modal title="Confirmar resgate" busy={isSubmitting} onClose={onClose}>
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
        {error && (
          <Alert tone={error.outcomeUnknown ? 'warning' : 'danger'}>{error.message}</Alert>
        )}
        <div className={styles.actions}>
          <Button loading={isSubmitting} onClick={onConfirm}>
            Confirmar resgate
          </Button>
          <Button variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </Modal>
  )
}
