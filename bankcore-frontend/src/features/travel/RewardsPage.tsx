import { Gift } from 'lucide-react'
import { generatePath } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge/Badge'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { paths } from '@/config/paths'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { formatDateTime } from '@/utils/date'
import { formatMiles } from '@/utils/miles'
import { DemoDataNotice } from './DemoDataNotice'
import { PackageFacts } from './PackageFacts'
import { PackagePhoto } from './PackagePhoto'
import styles from './RewardsPage.module.css'
import { findPackage } from './travelData'
import type { Reward } from './types'
import { useRewards } from './useTravel'

export function RewardsPage() {
  const rewards = useRewards(useCurrentAccountNumber())

  return (
    <>
      <PageHeader title="Minhas Recompensas" description="Pacotes que você já resgatou." />
      {rewards.status === 'success' && rewards.data.length > 0 ? (
        <div className={styles.page}>
          <DemoDataNotice />
          <ul role="list" className={styles.list}>
            {rewards.data.map((reward) => (
              <li key={reward.id}>
                <RewardItem {...reward} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Card>
          {rewards.status === 'loading' && (
            <div role="status">
              <span className="visually-hidden">Carregando recompensas</span>
              <Skeleton height="12rem" />
            </div>
          )}
          {rewards.status === 'error' && (
            <ErrorState
              title="Não foi possível carregar as recompensas"
              description={rewards.error.message}
              onRetry={rewards.reload}
            />
          )}
          {rewards.status === 'success' && (
            <EmptyState
              icon={Gift}
              title="Nenhuma recompensa ainda"
              description="Troque suas milhas por um destino e ele aparece aqui."
              action={<ButtonLink to={paths.travel}>Ver destinos</ButtonLink>}
            />
          )}
        </Card>
      )}
    </>
  )
}

function RewardItem({ date, miles, reward: { slug, code } }: Reward) {
  const travelPackage = findPackage(slug)
  // Saved by an older version of the catalog
  if (!travelPackage) return null

  return (
    <article className={styles.reward}>
      <PackagePhoto
        travelPackage={travelPackage}
        sizes="(max-width: 639px) 100vw, 18rem"
        className={styles.photo}
      />
      <div className={styles.details}>
        <div className={styles.heading}>
          <h2 className={styles.city}>
            {travelPackage.city}, {travelPackage.country}
          </h2>
          <Badge tone="info">Resgate demonstrativo</Badge>
        </div>
        <PackageFacts travelPackage={travelPackage} />
        <dl className={styles.receipt}>
          <div>
            <dt>Resgatado em</dt>
            <dd>{formatDateTime(date)}</dd>
          </div>
          <div>
            <dt>Milhas utilizadas</dt>
            <dd>{formatMiles(miles)}</dd>
          </div>
          <div>
            <dt>Código fictício</dt>
            <dd>{code}</dd>
          </div>
        </dl>
        <div>
          <ButtonLink
            to={generatePath(paths.travelPackage, { slug })}
            variant="secondary"
            size="sm"
            aria-label={`Ver detalhes de ${travelPackage.city}`}
          >
            Ver detalhes
          </ButtonLink>
        </div>
      </div>
    </article>
  )
}
