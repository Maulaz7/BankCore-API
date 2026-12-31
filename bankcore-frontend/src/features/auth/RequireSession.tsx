import { Navigate, Outlet, useLocation } from 'react-router'
import { Brand } from '@/components/layout/Brand'
import { ErrorState } from '@/components/ui/ErrorState/ErrorState'
import { paths } from '@/config/paths'
import styles from './RequireSession.module.css'
import { useSession } from './sessionContext'

/**
 * Renders the nested routes only for signed-in customers.
 * This is navigation, not security: the API must check every request.
 */
export function RequireSession() {
  const { state, retry } = useSession()
  const location = useLocation()

  switch (state.status) {
    case 'authenticated':
      return <Outlet />
    case 'anonymous': {
      // After signing out, the next customer starts from the beginning
      const from = state.reason === 'signed-out' ? undefined : location
      return <Navigate to={paths.login} state={{ from }} replace />
    }
    case 'error':
      return (
        <main className={styles.center}>
          <ErrorState
            title="Não foi possível abrir o BankCore"
            description={state.error.message}
            onRetry={retry}
          />
        </main>
      )
    case 'loading':
      return (
        <main className={styles.center}>
          <div role="status">
            <Brand />
            <span className="visually-hidden">Carregando</span>
          </div>
        </main>
      )
  }
}
