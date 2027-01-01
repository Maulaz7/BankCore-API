import { ArrowLeft, Check, MapPinOff, Plane } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button/Button'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { useToast } from '@/components/ui/Toast/toastContext'
import { paths } from '@/config/paths'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { formatMiles } from '@/utils/miles'
import { DemoDataNotice } from './DemoDataNotice'
import { PackageFacts } from './PackageFacts'
import styles from './PackagePage.module.css'
import { PackagePhoto } from './PackagePhoto'
import { RedeemDialog } from './RedeemDialog'
import { findPackage } from './travelData'
import type { TravelPackage } from './types'
import { useMilesSummary } from './useTravel'

export function PackagePage() {
  const travelPackage = findPackage(useParams().slug)

  if (!travelPackage) {
    return (
      <>
        <PageHeader title="Destino não encontrado" />
        <Card>
          <EmptyState
            icon={MapPinOff}
            title="Este destino não está no catálogo"
            description="Veja os destinos que você pode resgatar com suas milhas."
            action={<ButtonLink to={paths.travel}>Ver destinos</ButtonLink>}
          />
        </Card>
      </>
    )
  }

  const { city, country, summary, description, highlights, photo } = travelPackage
  return (
    <div className={styles.page}>
      <PageHeader title={`${city}, ${country}`} description={summary} />
      <ButtonLink to={paths.travel} variant="ghost" size="sm" icon={ArrowLeft}>
        Voltar aos destinos
      </ButtonLink>
      <div className={styles.grid}>
        <div className={styles.stack}>
          <figure className={styles.figure}>
            <PackagePhoto
              travelPackage={travelPackage}
              sizes="(max-width: 1023px) 100vw, 50rem"
              eager
              className={styles.photo}
            />
            <figcaption className={styles.credit}>
              Foto: <a href={photo.source}>{photo.author}</a>,{' '}
              <a href={photo.licenseUrl}>{photo.license}</a>
            </figcaption>
          </figure>
          <Card title="A experiência">
            <p>{description}</p>
            <ul role="list" className={styles.highlights}>
              {highlights.map((highlight) => (
                <li key={highlight}>
                  <Check size={18} aria-hidden="true" />
                  {highlight}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <RedeemCard travelPackage={travelPackage} />
      </div>
    </div>
  )
}

function RedeemCard({ travelPackage }: { travelPackage: TravelPackage }) {
  const accountNumber = useCurrentAccountNumber()
  const summary = useMilesSummary(accountNumber, 0)
  const navigate = useNavigate()
  const toast = useToast()
  const [isConfirming, setIsConfirming] = useState(false)

  const { city, miles } = travelPackage
  const balance = summary.status === 'success' ? summary.data.balance : undefined
  const missing = balance === undefined ? 0 : miles - balance

  return (
    <Card title="Resgate com milhas">
      <div className={styles.stack}>
        <p className={styles.miles}>{formatMiles(miles)}</p>
        <PackageFacts travelPackage={travelPackage} />
        {summary.status === 'error' ? (
          <ErrorState
            title="Não foi possível carregar seu saldo"
            description={summary.error.message}
            onRetry={summary.reload}
          />
        ) : (
          <div className={styles.balance}>
            {balance === undefined ? (
              <div role="status">
                <span className="visually-hidden">Carregando saldo de milhas</span>
                <Skeleton width="12rem" height="1.5rem" />
              </div>
            ) : (
              <p>
                Seu saldo: <strong>{formatMiles(balance)}</strong>
              </p>
            )}
            {missing > 0 && (
              <p id="milhas-faltantes" className={styles.missing}>
                Faltam {formatMiles(missing)} para este destino.
              </p>
            )}
          </div>
        )}
        <Button
          icon={Plane}
          fullWidth
          aria-disabled={balance === undefined || missing > 0}
          aria-describedby={missing > 0 ? 'milhas-faltantes' : undefined}
          onClick={() => setIsConfirming(true)}
        >
          Resgatar pacote
        </Button>
        <DemoDataNotice />
      </div>
      {isConfirming && balance !== undefined && (
        <RedeemDialog
          travelPackage={travelPackage}
          balance={balance}
          onClose={() => setIsConfirming(false)}
          onSuccess={() => {
            toast.success(`Resgate de ${city} registrado. Saldo: ${formatMiles(balance - miles)}.`)
            navigate(paths.rewards)
          }}
        />
      )}
    </Card>
  )
}
