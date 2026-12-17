import type { ReactNode } from 'react'
import { Asterisk } from './Brand'
import { Button } from './Button'
import { Icon } from './Icon'

export function Skeleton({ rows = 5, height = 52 }: { rows?: number; height?: number }) {
  return (
    <div className="skeletons" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} className="skeleton" style={{ height, animationDelay: `${index * 80}ms` }} />
      ))}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="state">
      <Asterisk className="state-mark" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state" data-tone="error" role="alert">
      <Icon name="alert" size={32} />
      <h3>This could not be loaded</h3>
      <p>{message}</p>
      {onRetry && (
        <Button variant="outline" icon="refresh" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className="badge" data-tone={tone.toLowerCase()}>
      {children}
    </span>
  )
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warning' | 'error' }) {
  return (
    <div className="notice" data-tone={tone}>
      <Icon name={tone === 'info' ? 'info' : 'alert'} />
      <div>{children}</div>
    </div>
  )
}

export function PageHeader({ eyebrow, title, accent, description, actions }: { eyebrow: string; title: string; accent?: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>
          {title} {accent && <span className="accent">{accent}</span>}
        </h1>
        {description && <p className="page-lede">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

export function Pagination({ page, pages, total, onChange }: { page: number; pages: number; total: number; onChange: (page: number) => void }) {
  return (
    <nav className="pagination" aria-label="Pagination">
      <span>
        {total} {total === 1 ? 'result' : 'results'}
      </span>
      <div>
        <Button variant="outline" size="sm" icon="chevronLeft" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <span className="pagination-page">
          Page {page} of {pages}
        </span>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
