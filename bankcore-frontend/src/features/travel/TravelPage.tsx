import { PageHeader } from '@/components/layout/PageHeader'
import { useCurrentAccountNumber } from '@/features/auth/useCurrentAccountNumber'
import { latestData } from '@/hooks/useQuery'
import { DemoDataNotice } from './DemoDataNotice'
import { MilesHistory } from './MilesHistory'
import { MilesSummaryCards } from './MilesSummaryCards'
import { PackageCard } from './PackageCard'
import { travelPackages } from './travelData'
import styles from './TravelPage.module.css'
import { useMilesSummary } from './useTravel'

export function TravelPage() {
  const accountNumber = useCurrentAccountNumber()
  const balance = latestData(useMilesSummary(accountNumber, 0))?.balance

  return (
    <div className={styles.page}>
      <PageHeader
        title="BankCore Travel"
        description="Acumule milhas e troque por experiências."
      />
      <div className={styles.sections}>
        <MilesSummaryCards />
        <section aria-labelledby="destinos" className={styles.catalog}>
          <h2 id="destinos" className={styles.title}>
            Destinos para resgatar
          </h2>
          <DemoDataNotice />
          <ul role="list" className={styles.packages}>
            {travelPackages.map((travelPackage) => (
              <li key={travelPackage.slug}>
                <PackageCard travelPackage={travelPackage} balance={balance} />
              </li>
            ))}
          </ul>
        </section>
        <MilesHistory />
      </div>
    </div>
  )
}
