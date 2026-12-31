import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button/ButtonLink'
import { Card } from '@/components/ui/Card/Card'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { paths } from '@/config/paths'
import { formatCurrency } from '@/utils/money'
import { PriceChange } from './PriceChange'
import styles from './StocksSummary.module.css'
import { useQuotes } from './useStocks'

const COUNT = 3

/** Favorites at a glance, for the dashboard. Without favorites, the first stocks. */
export function StocksSummary({ className }: { className?: string }) {
  const quotes = useQuotes()
  const stocks = quotes.status === 'success' ? quotes.data.acoes : []
  const favorites = stocks.filter(({ favorita }) => favorita)
  const shown = (favorites.length > 0 ? favorites : stocks).slice(0, COUNT)

  return (
    <Card
      title="Bolsa de valores"
      className={className}
      action={
        <ButtonLink to={paths.stocks} variant="ghost" size="sm">
          Ver bolsa
        </ButtonLink>
      }
    >
      {quotes.status === 'loading' && (
        <div role="status">
          <span className="visually-hidden">Carregando cotações</span>
          <Skeleton height="7.5rem" />
        </div>
      )}
      {quotes.status === 'error' && (
        <ErrorState
          title="Não foi possível carregar as cotações"
          description={quotes.error.message}
          onRetry={quotes.reload}
        />
      )}
      {quotes.status === 'success' && (
        <>
          <ul role="list" aria-label="Ações" className={styles.list}>
            {shown.map(({ codigo, nome, preco, variacao }) => (
              <li key={codigo}>
                <Link to={`${paths.stocks}?acao=${codigo}`} className={styles.stock}>
                  <strong>{codigo}</strong> <span className={styles.name}>{nome}</span>{' '}
                  <span className={styles.price}>{formatCurrency(preco)}</span>{' '}
                  <PriceChange percent={Number(variacao)} />
                </Link>
              </li>
            ))}
          </ul>
          <p className={styles.note}>Empresas fictícias e cotações simuladas.</p>
        </>
      )}
    </Card>
  )
}
