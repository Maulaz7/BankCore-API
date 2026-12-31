import { RotateCw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/Button/Button'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'

type ErrorStateProps = {
  title: string
  description?: string
  onRetry: () => void
}

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  return (
    <div role="alert">
      <EmptyState
        icon={TriangleAlert}
        title={title}
        description={description}
        action={
          <Button variant="secondary" size="sm" icon={RotateCw} onClick={onRetry}>
            Tentar novamente
          </Button>
        }
      />
    </div>
  )
}
