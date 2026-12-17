import { useState, type ReactNode } from 'react'
import { describeError, rpc } from '../lib/api'
import type { Row } from '../lib/types'
import { Button, IconButton } from '../ui/Button'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../ui/Feedback'
import { SearchBox } from '../ui/Fields'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'
import { EditorDrawer } from './EditorDrawer'
import { toValues, type Errors, type FieldDef } from './fields'

export interface Column<T> {
  label: string
  render: (row: T) => ReactNode
  sort?: (row: T) => string | number
  grow?: boolean
}

export interface CollectionProps<T> {
  noun: string
  header?: { eyebrow: string; title: string; accent: string; description: string }
  rows: T[] | undefined
  loading: boolean
  error?: string
  reload: () => void
  rowId: (row: T) => number
  rowTitle: (row: T) => string
  search: (row: T) => string
  columns: Column<T>[]
  fields: FieldDef[]
  defaults?: Row
  values?: (row: T | null) => Row
  validate?: (values: Row, row: T | null) => Errors
  save: (values: Row, row: T | null) => Promise<void>
  remove?: (row: T) => Promise<void>
  deleteInfo?: (row: T) => ReactNode
  deleteLabel?: string
  deleteDialog?: (row: T, close: () => void) => ReactNode
  reorder?: string
  filter?: { label: string; options: { value: string; label: string }[]; match: (row: T, value: string) => boolean }
  toolbar?: ReactNode
  addDisabled?: string
  autoOpen?: boolean
}

export function Collection<T>(props: CollectionProps<T>) {
  const { noun, header, rows, loading, error, reload, rowId, rowTitle, columns, fields } = props
  const notify = useToast()
  const [query, setQuery] = useState('')
  const [choice, setChoice] = useState('')
  const [sort, setSort] = useState<{ column: number; descending: boolean } | null>(null)
  const [editing, setEditing] = useState<{ row: T | null } | null>(props.autoOpen ? { row: null } : null)
  const [deleting, setDeleting] = useState<T | null>(null)
  const [busy, setBusy] = useState(false)

  const needle = query.trim().toLowerCase()
  let visible = (rows ?? []).filter((row) => props.search(row).toLowerCase().includes(needle) && (!choice || props.filter?.match(row, choice)))
  const sorter = sort ? columns[sort.column]?.sort : undefined
  if (sort && sorter) {
    visible = [...visible].sort((a, b) => {
      const left = sorter(a)
      const right = sorter(b)
      const result = typeof left === 'number' && typeof right === 'number' ? left - right : String(left).localeCompare(String(right))
      return sort.descending ? -result : result
    })
  }
  const canReorder = Boolean(props.reorder) && !needle && !choice && !sort

  const move = async (index: number, step: number) => {
    const ids = visible.map(rowId)
    const [id] = ids.splice(index, 1)
    ids.splice(index + step, 0, id)
    setBusy(true)
    try {
      await rpc('reorder_rows', { p_table: props.reorder, p_ids: ids })
      reload()
    } catch (failure) {
      notify.error(describeError(failure))
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleting || !props.remove) return
    setBusy(true)
    try {
      await props.remove(deleting)
      notify.success(`${rowTitle(deleting)} was deleted.`)
      setDeleting(null)
      reload()
    } catch (failure) {
      notify.error(describeError(failure))
    } finally {
      setBusy(false)
    }
  }

  const add = (
    <Button icon="plus" onClick={() => setEditing({ row: null })} disabled={Boolean(props.addDisabled)} title={props.addDisabled}>
      Add {noun}
    </Button>
  )

  return (
    <>
      {header && <PageHeader {...header} actions={add} />}
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder={`Search ${noun}s`} />
        {props.filter && (
          <select aria-label={props.filter.label} value={choice} onChange={(event) => setChoice(event.target.value)}>
            <option value="">{props.filter.label}: all</option>
            {props.filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}
        {props.toolbar}
        {!header && <span className="toolbar-end">{add}</span>}
      </div>

      {loading && <Skeleton />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {rows && visible.length === 0 && (
        <EmptyState title={rows.length ? 'Nothing matches' : `No ${noun}s yet`} action={rows.length ? undefined : add}>
          {rows.length ? 'Try a different search or filter.' : `Add the first ${noun} to see it here.`}
        </EmptyState>
      )}
      {visible.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {props.reorder && <th className="cell-order">Order</th>}
                {columns.map((column, index) => (
                  <th key={column.label} data-grow={column.grow || undefined} aria-sort={sort?.column === index ? (sort.descending ? 'descending' : 'ascending') : undefined}>
                    {column.sort ? (
                      <button
                        type="button"
                        onClick={() => setSort(sort?.column !== index ? { column: index, descending: false } : sort.descending ? null : { column: index, descending: true })}
                      >
                        {column.label}
                        <span aria-hidden="true">{sort?.column === index ? (sort.descending ? ' ↓' : ' ↑') : ' ↕'}</span>
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                ))}
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row, index) => (
                <tr key={rowId(row)}>
                  {props.reorder && (
                    <td className="cell-order" data-label="Order">
                      <IconButton icon="up" label={`Move ${rowTitle(row)} up`} disabled={!canReorder || busy || index === 0} onClick={() => void move(index, -1)} />
                      <IconButton icon="down" label={`Move ${rowTitle(row)} down`} disabled={!canReorder || busy || index === visible.length - 1} onClick={() => void move(index, 1)} />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.label} data-label={column.label} data-grow={column.grow || undefined}>
                      {column.render(row)}
                    </td>
                  ))}
                  <td className="cell-actions">
                    <IconButton icon="edit" label={`Edit ${rowTitle(row)}`} onClick={() => setEditing({ row })} />
                    {(props.remove || props.deleteDialog) && <IconButton icon="trash" tone="danger" label={`Delete ${rowTitle(row)}`} onClick={() => setDeleting(row)} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditorDrawer
          title={editing.row ? `Edit ${noun}` : `Add ${noun}`}
          fields={fields}
          initial={props.values ? props.values(editing.row) : toValues(fields, editing.row as object | null, props.defaults)}
          success={editing.row ? 'Changes saved.' : `The ${noun} was added.`}
          validate={(values) => props.validate?.(values, editing.row) ?? {}}
          onSave={async (values) => {
            await props.save(values, editing.row)
            reload()
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting &&
        (props.deleteDialog ? (
          props.deleteDialog(deleting, () => setDeleting(null))
        ) : (
          <ConfirmDialog title={`Delete ${noun}?`} confirmLabel={props.deleteLabel ?? 'Delete permanently'} busy={busy} onConfirm={() => void confirmDelete()} onClose={() => setDeleting(null)}>
            <p>
              <strong>{rowTitle(deleting)}</strong> will be permanently removed from the portfolio database.
            </p>
            {props.deleteInfo?.(deleting)}
          </ConfirmDialog>
        ))}
    </>
  )
}
