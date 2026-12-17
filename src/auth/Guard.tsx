import { Navigate, Outlet, useLocation } from 'react-router'
import { AuthScreen } from '../layout/AuthScreen'
import { Button } from '../ui/Button'
import { useAuth } from './context'

function Waiting() {
  return (
    <div className="boot" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>Checking your access…</p>
    </div>
  )
}

export function Guard() {
  const { status, session, recovering, signOut, refresh } = useAuth()
  const location = useLocation()

  if (recovering) return <Navigate to="/reset-password" replace />
  if (status === 'loading') return <Waiting />
  if (status === 'signed-out') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (status === 'error') {
    return (
      <AuthScreen title="Connection problem" lede="Your administrator access could not be checked.">
        <Button icon="refresh" onClick={refresh}>
          Try again
        </Button>
        <Button variant="ghost" onClick={() => void signOut()}>
          Sign out
        </Button>
      </AuthScreen>
    )
  }
  if (status === 'unauthorised') {
    return (
      <AuthScreen title="Not authorised" lede={`${session?.user.email ?? 'This account'} is signed in, but it is not an administrator of this portfolio.`}>
        <Button icon="logout" onClick={() => void signOut()}>
          Sign out
        </Button>
      </AuthScreen>
    )
  }
  return <Outlet />
}

export function PublicOnly() {
  const { status } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  if (status === 'loading') return <Waiting />
  if (status === 'signed-out') return <Outlet />
  return <Navigate to={from ?? '/'} replace />
}
