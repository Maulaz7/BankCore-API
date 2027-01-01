import { generatePath } from 'react-router'
import { Badge } from '@/components/ui/Badge/Badge'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { paths } from '@/config/paths'
import { formatMiles } from '@/utils/miles'
import styles from './PackageCard.module.css'
import { PackageFacts } from './PackageFacts'
import { PackagePhoto } from './PackagePhoto'
import type { TravelPackage } from './types'

type PackageCardProps = {
  travelPackage: TravelPackage
  /** In miles. Unknown while it loads, as the balance. */
  price?: number
  balance?: number
}

export function PackageCard({ travelPackage, price, balance }: PackageCardProps) {
  const { slug, city, country, summary } = travelPackage

  return (
    <article className={styles.card}>
      <PackagePhoto
        travelPackage={travelPackage}
        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 20rem"
      />
      <div className={styles.body}>
        <div>
          <h3 className={styles.city}>{city}</h3>
          <p className={styles.country}>{country}</p>
        </div>
        <p>{summary}</p>
        <PackageFacts travelPackage={travelPackage} />
        <div className={styles.footer}>
          <div className={styles.price}>
            {price === undefined || balance === undefined ? (
              // As tall as the price and the badge
              <Skeleton width="10rem" height="3.75rem" />
            ) : (
              <>
                <p className={styles.miles}>{formatMiles(price)}</p>
                {balance >= price ? (
                  <Badge tone="success">Você tem milhas suficientes</Badge>
                ) : (
                  <Badge>Faltam {formatMiles(price - balance)}</Badge>
                )}
              </>
            )}
          </div>
          <ButtonLink
            to={generatePath(paths.travelPackage, { slug })}
            variant="secondary"
            aria-label={`Ver detalhes de ${city}`}
          >
            Ver detalhes
          </ButtonLink>
        </div>
      </div>
    </article>
  )
}
