import { createBrowserRouter } from 'react-router'
import { ErrorPage } from '@/app/ErrorPage'
import { NotFoundPage } from '@/app/NotFoundPage'
import { AppLayout } from '@/components/layout/AppLayout'
import { paths } from '@/config/paths'
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { OpenAccountPage } from '@/features/auth/OpenAccountPage'
import { RequireSession } from '@/features/auth/RequireSession'
import { CardPage } from '@/features/cards/CardPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { StocksPage } from '@/features/stocks/StocksPage'
import { StatementPage } from '@/features/transactions/StatementPage'
import { TransfersPage } from '@/features/transfers/TransfersPage'
import { PackagePage } from '@/features/travel/PackagePage'
import { RewardsPage } from '@/features/travel/RewardsPage'
import { TravelPage } from '@/features/travel/TravelPage'

export const router = createBrowserRouter(
  [
    {
      errorElement: <ErrorPage />,
      children: [
        { path: paths.login, element: <LoginPage /> },
        { path: paths.openAccount, element: <OpenAccountPage /> },
        {
          element: <RequireSession />,
          children: [
            {
              element: <AppLayout />,
              children: [
                {
                  // Pathless route: keeps the layout visible when a page throws
                  errorElement: <ErrorPage />,
                  children: [
                    { path: paths.dashboard, element: <DashboardPage /> },
                    { path: paths.transfers, element: <TransfersPage /> },
                    { path: paths.card, element: <CardPage /> },
                    { path: paths.stocks, element: <StocksPage /> },
                    { path: paths.statement, element: <StatementPage /> },
                    { path: paths.travel, element: <TravelPage /> },
                    { path: paths.travelPackage, element: <PackagePage /> },
                    { path: paths.rewards, element: <RewardsPage /> },
                    { path: paths.changePassword, element: <ChangePasswordPage /> },
                    { path: '*', element: <NotFoundPage /> },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  // The demonstration is served from a subfolder
  { basename: import.meta.env.BASE_URL },
)
