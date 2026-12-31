import { Star } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Alert } from '@/components/ui/Alert/Alert'
import { Card } from '@/components/ui/Card/Card'
import { EmptyState } from '@/components/ui/EmptyState/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Skeleton } from '@/components/ui/Skeleton/Skeleton'
import { useAutoRefresh } from '@/hooks/useAutoRefresh'
import { cx } from '@/utils/cx'
import { formatTime } from '@/utils/date'
import { formatCurrency } from '@/utils/money'
import { PriceChange } from './PriceChange'
import { StockDetails } from './StockDetails'
import styles from './StocksPage.module.css'
import type { Quotes, StockPeriod } from './types'
import { useFavorites } from './useFavorites'
import { useQuotes } from './useStocks'

export function StocksPage() {
  const quotes = useQuotes()
  useAutoRefresh(quotes.reload)
  // A failed refresh keeps the last prices, with a warning
  const data = quotes.status === 'success' ? quotes.data : quotes.previous

  return (
    <>
      <PageHeader title="Bolsa" description="Acompanhe ações e escolha suas favoritas." />
      {data ? (
        <Market quotes={data} hasFailed={quotes.status === 'error'} />
      ) : (
        <Card>
          {quotes.status === 'error' ? (
            <ErrorState
              title="Não foi possível carregar as cotações"
              description={quotes.error.message}
              onRetry={quotes.reload}
            />
          ) : (
            <div role="status">
              <span className="visually-hidden">Carregando cotações</span>
              <Skeleton height="30rem" />
            </div>
          )}
        </Card>
      )}
    </>
  )
}

const periods: readonly string[] = ['DIA', 'SEMANA', 'MES', 'ANO'] satisfies StockPeriod[]

type MarketProps = {
  quotes: Quotes
  hasFailed: boolean
}

/** The stock and the period live in the URL, so reload and shared links keep them. */
function Market({ quotes: { acoes, atualizadoEm }, hasFailed }: MarketProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const filterRef = useRef<HTMLButtonElement>(null)
  const favorites = useFavorites()

  const stock =
    acoes.find(({ codigo }) => codigo === searchParams.get('acao')) ??
    acoes.find(({ favorita }) => favorita) ??
    acoes[0]
  const requested = searchParams.get('periodo') ?? ''
  const period = periods.includes(requested) ? (requested as StockPeriod) : 'MES'
  const visible = onlyFavorites ? acoes.filter(favorites.isFavorite) : acoes

  return (
    <div className={styles.page}>
      <div className={styles.grid}>
        <StockDetails
          stock={stock}
          period={period}
          onPeriodChange={(periodo) =>
            setSearchParams(
              { acao: stock.codigo, periodo },
              { replace: true, preventScrollReset: true },
            )
          }
        />

        <Card title="Ações">
          {hasFailed && (
            <div className={styles.warning}>
              <Alert tone="warning">Não foi possível atualizar os preços.</Alert>
            </div>
          )}
          <div className={styles.toolbar}>
            <button
              ref={filterRef}
              type="button"
              aria-pressed={onlyFavorites}
              className={cx(styles.filter, onlyFavorites && styles.active)}
              onClick={() => setOnlyFavorites(!onlyFavorites)}
            >
              <Star size={14} aria-hidden="true" />
              Só favoritas
            </button>
            <p className={styles.updated}>Variação de hoje, às {formatTime(atualizadoEm)}</p>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={Star}
              title="Nenhuma favorita"
              description="Marque a estrela de uma ação para acompanhá-la aqui."
            />
          ) : (
            <ul role="list" className={styles.list}>
              {visible.map((item) => {
                const isFavorite = favorites.isFavorite(item)
                return (
                  <li key={item.codigo} className={styles.item}>
                    <button
                      type="button"
                      aria-pressed={item === stock}
                      className={cx(styles.stock, item === stock && styles.selected)}
                      onClick={() =>
                        // Also scrolls to the top, where the chart is on small screens
                        setSearchParams({ acao: item.codigo, periodo: period }, { replace: true })
                      }
                    >
                      <span className={styles.name}>
                        <strong>{item.codigo}</strong> <span>{item.nome}</span>
                      </span>
                      <span className={styles.quote}>
                        <span>{formatCurrency(item.preco)}</span>{' '}
                        <PriceChange percent={Number(item.variacao)} />
                      </span>
                    </button>
                    <IconButton
                      icon={Star}
                      label={`Favoritar ${item.nome}`}
                      aria-pressed={isFavorite}
                      className={cx(isFavorite && styles.starred)}
                      onClick={() => {
                        // The row, and the focus with it, is about to leave the list
                        if (onlyFavorites) filterRef.current?.focus()
                        void favorites.toggle(item)
                      }}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
      <p className={styles.disclaimer}>
        Empresas fictícias e cotações simuladas. Nada aqui é recomendação de investimento.
      </p>
    </div>
  )
}
