import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card/Card'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { latestData } from '@/hooks/useQuery'
import { DemoDataNotice } from './DemoDataNotice'
import { MilesHistory } from './MilesHistory'
import { MilesSummaryCards } from './MilesSummaryCards'
import { PackageCard } from './PackageCard'
import { travelPackages } from './travelData'
import styles from './TravelPage.module.css'
import { useCatalog } from './useTravel'

export function TravelPage() {
  const accountNumber = useCurrentAccountNumber()
  const catalog = useCatalog(accountNumber)
  const data = latestData(catalog)

  return (
    <div className={styles.page}>
      <PageHeader
        title="BankCore Travel"
        description="Acumule milhas e troque por experiências."
      />
      <div className={styles.sections}>
        <MilesSummaryCards prices={data?.prices} />
        <section aria-labelledby="destinos" className={styles.catalog}>
          <h2 id="destinos" className={styles.title}>
            Destinos para resgatar
          </h2>
          <DemoDataNotice />
          {catalog.status === 'error' && (
            <Card>
              <ErrorState
                title="Não foi possível carregar os preços"
                description={catalog.error.message}
                onRetry={catalog.reload}
              />
            </Card>
          )}
          {catalog.status === 'loading' && (
            <p role="status" className="visually-hidden">
              Carregando preços
            </p>
          )}
          <ul role="list" className={styles.packages}>
            {travelPackages.map((travelPackage) => (
              <li key={travelPackage.slug}>
                <PackageCard
                  travelPackage={travelPackage}
                  price={data?.prices[travelPackage.slug]}
                  balance={data?.balance}
                />
              </li>
            ))}
          </ul>
        </section>
        <MilesHistory />
      </div>
    </div>
  )
}
