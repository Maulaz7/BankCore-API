import { ArrowLeft, Check, MapPinOff, Plane } from 'lucide-react'
import { useRef, useState } from 'react'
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
import { useOperation } from '@/hooks/useOperation'
import { latestData } from '@/hooks/useQuery'
import { formatMiles } from '@/utils/miles'
import { DemoDataNotice } from './DemoDataNotice'
import { PackageFacts } from './PackageFacts'
import styles from './PackagePage.module.css'
import { PackagePhoto } from './PackagePhoto'
import { RedeemDialog } from './RedeemDialog'
import { findPackage } from './travelData'
import { redeemPackage } from './travelService'
import type { TravelPackage } from './types'
import { useCatalog } from './useTravel'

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
  const catalog = useCatalog(accountNumber)
  const navigate = useNavigate()
  const toast = useToast()
  const [isConfirming, setIsConfirming] = useState(false)
  const isDone = useRef(false)
  // Lives here, not in the dialog: closing it after an unknown outcome must not lose the key
  const operation = useOperation((pacote: string, key) => redeemPackage(accountNumber, pacote, key))

  const { slug, city } = travelPackage
  const data = latestData(catalog)
  const price = data?.prices[slug]
  const missing = data && price !== undefined ? price - data.balance : 0

  const handleConfirm = () => {
    // The dialog stays open for a moment after the redemption: a double click must not repeat it
    if (isDone.current) return
    void operation.submit(slug, () => {
      isDone.current = true
      toast.success(`Resgate de ${city} registrado.`)
      navigate(paths.rewards)
    })
  }

  const handleClose = () => {
    setIsConfirming(false)
    // Refused: the balance on screen is out of date
    if (operation.error && !operation.error.outcomeUnknown) {
      operation.clearError()
      catalog.reload()
    }
  }

  return (
    <Card title="Resgate com milhas">
      <div className={styles.stack}>
        {catalog.status === 'error' ? (
          <ErrorState
            title="Não foi possível carregar o preço"
            description={catalog.error.message}
            onRetry={catalog.reload}
          />
        ) : data && price !== undefined ? (
          <p className={styles.miles}>{formatMiles(price)}</p>
        ) : (
          <div role="status">
            <span className="visually-hidden">Carregando preço e saldo de milhas</span>
            <Skeleton width="12rem" height="2.1875rem" />
          </div>
        )}
        <PackageFacts travelPackage={travelPackage} />
        <div className={styles.balance}>
          <p>
            Seu saldo: <strong>{data ? formatMiles(data.balance) : '...'}</strong>
          </p>
          {missing > 0 && (
            <p id="milhas-faltantes" className={styles.missing}>
              Faltam {formatMiles(missing)} para este destino.
            </p>
          )}
        </div>
        <Button
          icon={Plane}
          fullWidth
          aria-disabled={catalog.status !== 'success' || price === undefined || missing > 0}
          aria-describedby={missing > 0 ? 'milhas-faltantes' : undefined}
          onClick={() => setIsConfirming(true)}
        >
          Resgatar pacote
        </Button>
        <DemoDataNotice />
      </div>
      {isConfirming && data && price !== undefined && (
        <RedeemDialog
          travelPackage={travelPackage}
          price={price}
          balance={data.balance}
          isSubmitting={operation.isSubmitting}
          error={operation.error}
          onConfirm={handleConfirm}
          onClose={handleClose}
        />
      )}
    </Card>
  )
}
