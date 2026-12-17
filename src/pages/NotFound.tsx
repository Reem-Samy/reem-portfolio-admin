import { ButtonLink } from '../ui/Button'
import { EmptyState } from '../ui/Feedback'

export function NotFoundPage() {
  return (
    <EmptyState title="Page not found" action={<ButtonLink to="/">Back to overview</ButtonLink>}>
      The address does not match any dashboard page.
    </EmptyState>
  )
}
