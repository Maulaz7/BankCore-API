import { TriangleAlert } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button/Button'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'

/** Shown inside the layout when a page fails to render. */
export function ErrorPage() {
  return (
    <>
      <PageHeader title="Algo deu errado" />
      <Card>
        <EmptyState
          icon={TriangleAlert}
          title="Não foi possível exibir esta página"
          description="Recarregue para tentar novamente."
          action={<Button onClick={() => window.location.reload()}>Recarregar</Button>}
        />
      </Card>
    </>
  )
}
