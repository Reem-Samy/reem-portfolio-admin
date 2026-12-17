import { createBrowserRouter } from 'react-router'
import { Guard, PublicOnly } from '../auth/Guard'
import { Shell } from '../layout/Shell'
import { ForgotPasswordPage } from '../pages/ForgotPassword'
import { LoginPage } from '../pages/Login'
import { NotFoundPage } from '../pages/NotFound'
import { ResetPasswordPage } from '../pages/ResetPassword'
import { RouteError } from '../pages/RouteError'

export const router = createBrowserRouter([
  {
    ErrorBoundary: RouteError,
    HydrateFallback: () => null,
    children: [
      { element: <PublicOnly />, children: [{ path: 'login', Component: LoginPage }, { path: 'forgot-password', Component: ForgotPasswordPage }] },
      { path: 'reset-password', Component: ResetPasswordPage },
      {
        element: <Guard />,
        children: [
          {
            Component: Shell,
            children: [
              {
                ErrorBoundary: RouteError,
                children: [
                  { index: true, lazy: async () => ({ Component: (await import('../pages/Overview')).OverviewPage }) },
                  { path: '*', Component: NotFoundPage },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])
