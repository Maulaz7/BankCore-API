import {
  CreditCard as CreditCardIcon,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  ReceiptText,
  ShoppingBag,
  Undo2,
} from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button/Button'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { EntryList } from '@/components/ui/EntryList/EntryList'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Pagination } from '@/components/ui/Pagination/Pagination'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { useToast } from '@/components/ui/Toast/toastContext'
import { useCurrentSession } from '@/features/auth/sessionContext'
import { latestData } from '@/hooks/useQuery'
import { toApiError } from '@/services/apiError'
import { decimalToCents, formatCurrency } from '@/utils/money'
import { CardFace } from './CardFace'
import { PayBillDialog, PurchaseDialog } from './CardOperationDialog'
import styles from './CardPage.module.css'
import { getCardNumber, requestCard, setCardBlocked } from './cardService'
import { LimitMeter } from './LimitMeter'
import type { CardEntry, CreditCard } from './types'
import { useCard, useCardEntries } from './useCard'

export function CardPage() {
  const { numero } = useCurrentSession()
  const card = useCard(numero)
  const [isNew, setIsNew] = useState(false)
  // After an operation, the previous data stays until the new one arrives
  const data = latestData(card)

  return (
    <>
      <PageHeader title="Cartão" description="Limite, fatura e segurança do seu cartão." />
      {card.status === 'error' ? (
        <Card>
          <ErrorState
            title="Não foi possível carregar o cartão"
            description={card.error.message}
            onRetry={card.reload}
          />
        </Card>
      ) : data === undefined ? (
        <Card>
          <div role="status">
            <span className="visually-hidden">Carregando cartão</span>
            <Skeleton height="17.5rem" />
          </div>
        </Card>
      ) : data === null ? (
        <RequestCard
          accountNumber={numero}
          onSuccess={() => {
            setIsNew(true)
            card.reload()
          }}
        />
      ) : (
        <CardDetails
          card={data}
          isUpdating={card.status === 'loading'}
          isNew={isNew}
          onChange={card.reload}
        />
      )}
    </>
  )
}

function RequestCard({
  accountNumber,
  onSuccess,
}: {
  accountNumber: number
  onSuccess: () => void
}) {
  const toast = useToast()
  const { isRunning, run } = useAction()

  return (
    <Card>
      <EmptyState
        icon={CreditCardIcon}
        title="Você ainda não tem um cartão"
        description="O cartão é gratuito e pode ser usado na hora. As compras são simuladas."
        action={
          <Button
            loading={isRunning}
            onClick={() =>
              run(async () => {
                await requestCard(accountNumber)
                toast.success('Seu cartão está pronto.')
                onSuccess()
              })
            }
          >
            Pedir cartão
          </Button>
        }
      />
    </Card>
  )
}

const PAGE_SIZE = 10

type CardDetailsProps = {
  card: CreditCard
  /** `card` may be out of date: wait before acting on the bill or the lock. */
  isUpdating: boolean
  /** Just requested: the button that had the focus is gone. */
  isNew: boolean
  onChange: () => void
}

function CardDetails({ card, isUpdating, isNew, onChange }: CardDetailsProps) {
  const { numero, titular } = useCurrentSession()
  const toast = useToast()
  const [number, setNumber] = useState<string>()
  const [dialog, setDialog] = useState<'purchase' | 'payment'>()
  const [page, setPage] = useState(1)
  const entries = useCardEntries(numero, page - 1, PAGE_SIZE)
  const reveal = useAction()
  const block = useAction()

  const total = latestData(entries)?.total ?? 0
  const hasBill = decimalToCents(card.fatura) > 0
  const dialogProps = {
    accountNumber: numero,
    card,
    onClose: () => setDialog(undefined),
    onSuccess: () => {
      onChange()
      setPage(1)
      entries.reload()
    },
  }

  return (
    <div className={styles.page}>
      <div className={styles.grid}>
        <Card title="Meu cartão">
          <div className={styles.stack}>
            <CardFace card={card} holder={titular} number={number} />
            <div className={styles.actions}>
              <Button
                autoFocus={isNew}
                variant="secondary"
                icon={number ? EyeOff : Eye}
                loading={reveal.isRunning}
                onClick={() =>
                  number
                    ? setNumber(undefined)
                    : reveal.run(async () => setNumber(await getCardNumber(numero)))
                }
              >
                {number ? 'Ocultar número' : 'Mostrar número'}
              </Button>
              <Button
                variant="secondary"
                icon={card.bloqueado ? LockOpen : Lock}
                loading={block.isRunning || isUpdating}
                onClick={() =>
                  block.run(async () => {
                    const { bloqueado } = await setCardBlocked(numero, !card.bloqueado)
                    toast.success(bloqueado ? 'Cartão bloqueado.' : 'Cartão desbloqueado.')
                    onChange()
                  })
                }
              >
                {card.bloqueado ? 'Desbloquear' : 'Bloquear'}
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Fatura atual">
          <div className={styles.stack}>
            <p className={styles.bill}>{formatCurrency(card.fatura)}</p>
            <LimitMeter card={card} />
            {card.bloqueado && (
              <p className={styles.note}>
                Com o cartão bloqueado, novas compras são recusadas. A fatura ainda pode ser paga.
              </p>
            )}
            <div className={styles.actions}>
              <Button
                icon={ReceiptText}
                loading={isUpdating}
                // Still focusable: paying the whole bill returns the focus here
                aria-disabled={!hasBill || undefined}
                onClick={() => setDialog('payment')}
              >
                {hasBill ? 'Pagar fatura' : 'Nada a pagar'}
              </Button>
              <Button variant="secondary" icon={ShoppingBag} onClick={() => setDialog('purchase')}>
                Simular compra
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Compras e pagamentos">
        <EntryList
          entries={entries}
          toEntry={toEntry}
          skeletonRows={Math.min(PAGE_SIZE, total || 3)}
          loadingLabel="Carregando compras"
          errorTitle="Não foi possível carregar as compras"
          empty={{
            icon: ShoppingBag,
            title: 'Nenhuma compra',
            description: 'As compras e os pagamentos aparecem aqui.',
          }}
        />
        <Pagination
          page={page}
          totalPages={Math.ceil(total / PAGE_SIZE)}
          onPageChange={setPage}
        />
      </Card>

      {dialog === 'purchase' && <PurchaseDialog {...dialogProps} />}
      {dialog === 'payment' && <PayBillDialog {...dialogProps} />}
    </div>
  )
}

/** A payment lowers the bill, so it carries the minus sign. */
function toEntry({ tipo, descricao, valor, data }: CardEntry) {
  const isPayment = tipo === 'PAGAMENTO'
  return {
    icon: isPayment ? Undo2 : ShoppingBag,
    description: descricao,
    date: data,
    amount: `${isPayment ? '-' : ''}${formatCurrency(valor)}`,
    isCredit: isPayment,
  }
}

/** For requests that are safe to repeat. Those that move money use useOperation. */
function useAction() {
  const toast = useToast()
  const [isRunning, setIsRunning] = useState(false)

  const run = async (action: () => Promise<void>) => {
    setIsRunning(true)
    try {
      await action()
    } catch (reason) {
      toast.error(toApiError(reason).message)
    } finally {
      setIsRunning(false)
    }
  }

  return { isRunning, run }
}
