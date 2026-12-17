import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useUnread } from '../layout/unread'
import { deleteRow, describeError, list, updateRow } from '../lib/api'
import { formatDateTime, initials, timeAgo } from '../lib/format'
import { readPreferences } from '../lib/preferences'
import type { ContactMessage, MessageStatus } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Button } from '../ui/Button'
import { Badge, EmptyState, ErrorState, PageHeader, Pagination, Skeleton } from '../ui/Feedback'
import { SearchBox } from '../ui/Fields'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

const FILTERS = ['All', 'Unread', 'Read', 'Archived'] as const

const replyLink = (message: ContactMessage) =>
  `mailto:${encodeURIComponent(message.sender_email).replace('%40', '@')}?subject=${encodeURIComponent(`Re: your ${message.project_type} enquiry`)}&body=${encodeURIComponent(`Hi ${message.sender_name},\n\n`)}`

export function MessagesPage() {
  const { data, error, loading, reload } = useLoad(() => list<ContactMessage>('contact_messages', ['created_at:desc', 'message_id:desc']))
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [changed, setChanged] = useState<Record<number, MessageStatus>>({})
  const [deleting, setDeleting] = useState<ContactMessage | null>(null)
  const [busy, setBusy] = useState(false)
  const opened = useRef(new Set<number>())
  const notify = useToast()
  const { refreshUnread } = useUnread()
  const filter = FILTERS.find((item) => item === params.get('filter')) ?? 'All'
  const selectedId = Number(params.get('id')) || null

  const messages = (data ?? []).map((message) => ({ ...message, status: changed[message.message_id] ?? message.status }))
  const selected = messages.find((message) => message.message_id === selectedId) ?? null
  const needle = query.trim().toLowerCase()
  const found = messages.filter(
    (message) =>
      (filter === 'All' ? message.status !== 'Archived' : message.status === filter) &&
      (!needle || `${message.sender_name} ${message.sender_email} ${message.project_type} ${message.message}`.toLowerCase().includes(needle)),
  )
  const size = readPreferences().pageSize
  const pages = Math.max(1, Math.ceil(found.length / size))
  const current = Math.min(page, pages)

  const mark = async (message: ContactMessage, status: MessageStatus) => {
    try {
      await updateRow('contact_messages', 'message_id', message.message_id, { status })
      setChanged((value) => ({ ...value, [message.message_id]: status }))
      refreshUnread()
      notify.success(status === 'Archived' ? 'Message archived.' : `Marked as ${status.toLowerCase()}.`)
    } catch (failure) {
      notify.error(describeError(failure))
    }
  }

  useEffect(() => {
    if (!selected || opened.current.has(selected.message_id)) return
    opened.current.add(selected.message_id)
    if (selected.status !== 'Unread') return
    const id = selected.message_id
    void updateRow('contact_messages', 'message_id', id, { status: 'Read' }).then(
      () => {
        setChanged((value) => ({ ...value, [id]: 'Read' }))
        refreshUnread()
      },
      (failure: unknown) => notify.error(describeError(failure)),
    )
  })

  const set = (name: string, value: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: true },
    )

  const open = (message: ContactMessage) => {
    opened.current.delete(message.message_id)
    set('id', String(message.message_id))
  }

  const remove = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteRow('contact_messages', 'message_id', deleting.message_id)
      notify.success('Message deleted.')
      setDeleting(null)
      set('id', '')
      refreshUnread()
      reload()
    } catch (failure) {
      notify.error(describeError(failure))
    } finally {
      setBusy(false)
    }
  }

  const tally = (item: (typeof FILTERS)[number]) => messages.filter((message) => (item === 'All' ? message.status !== 'Archived' : message.status === item)).length

  return (
    <>
      <PageHeader
        eyebrow="Contact form"
        title="Visitor"
        accent="messages."
        description="Everything sent through the website’s contact form."
        actions={
          <Button
            variant="outline"
            icon="refresh"
            onClick={() => {
              setChanged({})
              reload()
              refreshUnread()
            }}
          >
            Refresh
          </Button>
        }
      />
      <div className="toolbar">
        <span className="segmented" role="group" aria-label="Filter messages">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => {
                setPage(1)
                set('filter', item === 'All' ? '' : item)
              }}
            >
              {item} {data ? tally(item) : ''}
            </button>
          ))}
        </span>
        <SearchBox
          value={query}
          onChange={(value) => {
            setQuery(value)
            setPage(1)
          }}
          placeholder="Search messages"
        />
      </div>
      {loading && <Skeleton rows={5} height={70} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="inbox" data-open={selected ? true : undefined}>
          <div className="inbox-list">
            {found.length === 0 && <EmptyState title={needle ? 'Nothing matches' : 'No messages here'}>{needle ? 'Try a different search.' : 'New contact form messages arrive here.'}</EmptyState>}
            <ul>
              {found.slice((current - 1) * size, current * size).map((message) => (
                <li key={message.message_id}>
                  <button type="button" data-unread={message.status === 'Unread' || undefined} aria-current={message.message_id === selectedId || undefined} onClick={() => open(message)}>
                    <span className="inbox-name">{message.sender_name}</span>
                    <small>{timeAgo(message.created_at)}</small>
                    <span className="inbox-subject">{message.project_type}</span>
                    <span className="inbox-preview">{message.message}</span>
                  </button>
                </li>
              ))}
            </ul>
            {found.length > size && <Pagination page={current} pages={pages} total={found.length} onChange={setPage} />}
          </div>
          <section className="panel inbox-detail" aria-live="polite">
            {!selected && <EmptyState title="Select a message">Choose a message on the left to read it.</EmptyState>}
            {selected && (
              <article key={selected.message_id}>
                <Button variant="ghost" size="sm" icon="chevronLeft" className="inbox-back" onClick={() => set('id', '')}>
                  All messages
                </Button>
                <header>
                  <span className="avatar">{initials(selected.sender_name)}</span>
                  <div>
                    <h2>{selected.sender_name}</h2>
                    <a href={replyLink(selected)}>{selected.sender_email}</a>
                  </div>
                  <Badge tone={selected.status}>{selected.status}</Badge>
                </header>
                <dl className="facts">
                  <div>
                    <dt>Subject / service</dt>
                    <dd>{selected.project_type}</dd>
                  </div>
                  <div>
                    <dt>Received</dt>
                    <dd>{formatDateTime(selected.created_at)}</dd>
                  </div>
                </dl>
                <p className="inbox-body">{selected.message}</p>
                <div className="inbox-actions">
                  <a className="btn" data-variant="primary" href={replyLink(selected)}>
                    Reply by email
                  </a>
                  <Button
                    variant="outline"
                    size="md"
                    icon="copy"
                    onClick={() =>
                      void navigator.clipboard.writeText(selected.sender_email).then(
                        () => notify.success('Email address copied.'),
                        () => notify.error('The address could not be copied.'),
                      )
                    }
                  >
                    Copy address
                  </Button>
                  <Button variant="ghost" icon="messages" onClick={() => void mark(selected, selected.status === 'Unread' ? 'Read' : 'Unread')}>
                    {selected.status === 'Unread' ? 'Mark as read' : 'Mark as unread'}
                  </Button>
                  <Button variant="ghost" icon="archive" onClick={() => void mark(selected, selected.status === 'Archived' ? 'Read' : 'Archived')}>
                    {selected.status === 'Archived' ? 'Restore' : 'Archive'}
                  </Button>
                  <Button variant="danger" icon="trash" onClick={() => setDeleting(selected)}>
                    Delete
                  </Button>
                </div>
              </article>
            )}
          </section>
        </div>
      )}
      {deleting && (
        <ConfirmDialog title="Delete message?" confirmLabel="Delete permanently" busy={busy} onConfirm={() => void remove()} onClose={() => setDeleting(null)}>
          <p>
            The message from <strong>{deleting.sender_name}</strong> will be permanently removed. Archive it instead if you may need it later.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
