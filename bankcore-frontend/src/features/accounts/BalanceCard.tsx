import { Eye, EyeOff, Wallet } from 'lucide-react'
import { Card } from '@/components/ui/Card/Card'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { formatCurrency } from '@/utils/money'
import styles from './BalanceCard.module.css'
import type { useAccount } from './useAccount'
import { useBalanceHidden } from './useBalanceHidden'

type BalanceCardProps = {
  account: ReturnType<typeof useAccount>
}

export function BalanceCard({ account }: BalanceCardProps) {
  const [isHidden, setIsHidden] = useBalanceHidden()

  return (
    <Card
      title="Saldo disponível"
      icon={Wallet}
      action={
        <IconButton
          icon={isHidden ? Eye : EyeOff}
          label={isHidden ? 'Mostrar saldo' : 'Ocultar saldo'}
          onClick={() => setIsHidden(!isHidden)}
        />
      }
    >
      {account.status === 'loading' && (
        <div role="status" className={styles.loading}>
          <span className="visually-hidden">Carregando saldo</span>
          <Skeleton width="10rem" height="2.1875rem" />
          <Skeleton width="6rem" height="1.3125rem" />
        </div>
      )}

      {account.status === 'error' && (
        <ErrorState
          title="Não foi possível carregar o saldo"
          description={account.error.message}
          onRetry={account.reload}
        />
      )}

      {account.status === 'success' && (
        <>
          <p className={styles.balance}>
            {isHidden ? (
              <>
                <span aria-hidden="true">R$ ••••••</span>
                <span className="visually-hidden">Saldo oculto</span>
              </>
            ) : (
              formatCurrency(account.data.saldo)
            )}
          </p>
          <p className={styles.owner}>Conta {account.data.numero}</p>
        </>
      )}
    </Card>
  )
}
