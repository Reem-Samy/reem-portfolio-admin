import { Button } from '../ui/Button'
import { EmptyState } from '../ui/Feedback'

export function RouteError() {
  return (
    <EmptyState
      title="Something went wrong"
      action={
        <Button icon="refresh" onClick={() => window.location.reload()}>
          Reload the dashboard
        </Button>
      }
    >
      This page could not be shown. Reloading usually fixes it.
    </EmptyState>
  )
}
