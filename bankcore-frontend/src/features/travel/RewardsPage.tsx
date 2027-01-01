import { Gift } from 'lucide-react'
import { useState } from 'react'
import { generatePath } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge/Badge'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Pagination } from '@/components/ui/Pagination/Pagination'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { paths } from '@/config/paths'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { latestData } from '@/hooks/useQuery'
import { formatDateTime } from '@/utils/date'
import { formatMiles } from '@/utils/miles'
import { DemoDataNotice } from './DemoDataNotice'
import { PackageFacts } from './PackageFacts'
import { PackagePhoto } from './PackagePhoto'
import styles from './RewardsPage.module.css'
import { findPackage } from './travelData'
import type { MilesEntry } from './types'
import { useRewards } from './useTravel'

const PAGE_SIZE = 10

export function RewardsPage() {
  const accountNumber = useCurrentAccountNumber()
  const [page, setPage] = useState(1)
  const rewards = useRewards(accountNumber, page - 1, PAGE_SIZE)
  const total = latestData(rewards)?.total ?? 0

  return (
    <>
      <PageHeader title="Minhas Recompensas" description="Pacotes que você já resgatou." />
      {rewards.status === 'success' && rewards.data.itens.length > 0 ? (
        <div className={styles.page}>
          <DemoDataNotice />
          <ul role="list" className={styles.list}>
            {rewards.data.itens.map((reward) => (
              <li key={reward.id}>
                <RewardItem {...reward} />
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            totalPages={Math.ceil(total / PAGE_SIZE)}
            onPageChange={setPage}
          />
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

function RewardItem({ data, milhas, pacote, codigo }: MilesEntry) {
  const travelPackage = findPackage(pacote ?? undefined)
  // The catalog no longer has it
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
            <dd>{formatDateTime(data)}</dd>
          </div>
          <div>
            <dt>Milhas utilizadas</dt>
            <dd>{formatMiles(milhas)}</dd>
          </div>
          <div>
            <dt>Código fictício</dt>
            <dd>{codigo}</dd>
          </div>
        </dl>
        <div>
          <ButtonLink
            to={generatePath(paths.travelPackage, { slug: travelPackage.slug })}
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
