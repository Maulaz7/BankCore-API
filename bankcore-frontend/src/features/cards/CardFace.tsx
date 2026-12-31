import { Landmark, Lock, Nfc } from 'lucide-react'
import { Badge } from '@/components/ui/Badge/Badge'
import { cx } from '@/utils/cx'
import styles from './CardFace.module.css'
import type { CreditCard } from './types'

type CardFaceProps = {
  card: CreditCard
  holder: string
  /** The full number, when the customer chose to see it. */
  number?: string
}

/** Drawing of the card. */
export function CardFace({ card, holder, number }: CardFaceProps) {
  return (
    <div className={cx(styles.face, card.bloqueado && styles.blocked)}>
      <div className={styles.row}>
        <span className={styles.brand}>
          <Landmark size={20} aria-hidden="true" />
          BankCore
        </span>
        {card.bloqueado ? (
          <Badge tone="warning">
            <Lock size={12} aria-hidden="true" />
            Bloqueado
          </Badge>
        ) : (
          <Nfc size={20} aria-hidden="true" />
        )}
      </div>
      <p className={styles.number} aria-live="polite">
        {number ? (
          number.replace(/(\d{4})(?=\d)/g, '$1 ')
        ) : (
          <>
            <span aria-hidden="true">•••• •••• •••• {card.ultimosDigitos}</span>
            <span className="visually-hidden">Cartão com final {card.ultimosDigitos}</span>
          </>
        )}
      </p>
      <dl className={styles.row}>
        <div className={styles.holder}>
          <dt>Titular</dt>
          <dd>{holder}</dd>
        </div>
        <div>
          <dt>Validade</dt>
          <dd>{card.validade}</dd>
        </div>
      </dl>
    </div>
  )
}
