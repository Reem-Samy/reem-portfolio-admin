import type { ReactNode } from 'react'
import { deleteRow, insertRow, list, updateRow } from '../lib/api'
import type { Row } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Collection, type CollectionProps } from './Collection'
import { fromValues, type FieldDef } from './fields'

export interface Ordered {
  id: number
  sort_order: number
}

type Shared<T> = Pick<CollectionProps<T>, 'noun' | 'header' | 'columns' | 'rowTitle' | 'search' | 'filter' | 'defaults' | 'validate' | 'toolbar' | 'deleteInfo'>

interface SimpleProps<T extends Ordered> extends Shared<T> {
  table: string
  fields: FieldDef[]
  where?: (row: T) => boolean
  extra?: (values: Row, rows: T[]) => Row
  footnote?: ReactNode
}

export function SimpleCollection<T extends Ordered>({ table, where, extra, footnote, fields, ...rest }: SimpleProps<T>) {
  const { data, error, loading, reload } = useLoad(() => list<T>(table, table === 'process_steps' ? ['step_number', 'id'] : ['sort_order', 'id']), table)
  const rows = data && where ? data.filter(where) : data

  return (
    <>
      <Collection<T>
        {...rest}
        fields={fields}
        rows={rows}
        loading={loading}
        error={error}
        reload={reload}
        reorder={table}
        rowId={(row) => row.id}
        save={async (values, row) => {
          const record = { ...fromValues(fields, values), ...extra?.(values, data ?? []) }
          if (row) await updateRow(table, 'id', row.id, record)
          else {
            const rank = table === 'process_steps' ? 'step_number' : 'sort_order'
            const taken = (data ?? []).filter((item) => !where || where(item)).map((item) => Number((item as unknown as Row)[rank]) || 0)
            const next = taken.length ? { [rank]: Math.max(...taken) + 1 } : {}
            await insertRow(table, { ...next, ...record })
          }
        }}
        remove={(row) => deleteRow(table, 'id', row.id)}
      />
      {footnote}
    </>
  )
}
