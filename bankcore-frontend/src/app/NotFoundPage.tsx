import { SearchX } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { paths } from '@/config/paths'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Página não encontrada" />
      <Card>
        <EmptyState
          icon={SearchX}
          title="Este endereço não existe"
          description="Confira o endereço digitado ou volte para o início."
          action={<ButtonLink to={paths.dashboard}>Ir para o Dashboard</ButtonLink>}
        />
      </Card>
    </>
  )
}
