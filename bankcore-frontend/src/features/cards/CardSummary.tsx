import { CreditCard as CreditCardIcon } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { paths } from '@/config/paths'
import { useCurrentSession } from '@/features/auth/sessionContext'
import { formatCurrency } from '@/utils/money'
import { CardFace } from './CardFace'
import styles from './CardSummary.module.css'
import { LimitMeter } from './LimitMeter'
import { useCard } from './useCard'

/** The card at a glance, for the dashboard. */
export function CardSummary() {
  const { numero, titular } = useCurrentSession()
  const card = useCard(numero)

  return (
    <Card
      title="Cartão de crédito"
      action={
        card.status === 'success' &&
        card.data && (
          <ButtonLink to={paths.card} variant="ghost" size="sm">
            Ver cartão
          </ButtonLink>
        )
      }
    >
      {card.status === 'loading' && (
        <div role="status" className={styles.summary}>
          <span className="visually-hidden">Carregando cartão</span>
          <Skeleton height="12rem" />
          <Skeleton height="6.0625rem" />
        </div>
      )}
      {card.status === 'error' && (
        <ErrorState
          title="Não foi possível carregar o cartão"
          description={card.error.message}
          onRetry={card.reload}
        />
      )}
      {card.status === 'success' &&
        (card.data ? (
          <div className={styles.summary}>
            <CardFace card={card.data} holder={titular} />
            <div>
              <p className={styles.label}>Fatura atual</p>
              <p className={styles.bill}>{formatCurrency(card.data.fatura)}</p>
            </div>
            <LimitMeter card={card.data} />
          </div>
        ) : (
          <EmptyState
            icon={CreditCardIcon}
            title="Você ainda não tem um cartão"
            description="Peça o seu, sem custo, e acompanhe a fatura por aqui."
            action={<ButtonLink to={paths.card}>Conhecer o cartão</ButtonLink>}
          />
        ))}
    </Card>
  )
}
