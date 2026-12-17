import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Collection } from '../features/Collection'
import { fromValues, type FieldDef } from '../features/fields'
import { describeError, insertRow, list, rpc, updateRow } from '../lib/api'
import { orNull, plural, slugify, text } from '../lib/format'
import type { Category, Project } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Badge, Notice } from '../ui/Feedback'
import { Select } from '../ui/Fields'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

const FIELDS: FieldDef[] = [
  { name: 'name', label: 'Name', type: 'text', required: true, max: 80 },
  { name: 'slug', label: 'Slug', type: 'text', max: 80, hint: 'Leave empty to create it from the name.' },
  { name: 'description', label: 'Description', type: 'textarea', max: 400 },
  { name: 'image_url', label: 'Cover image', type: 'file', folder: 'categories' },
  { name: 'is_visible', label: 'Visible on the website', type: 'switch' },
]

async function load() {
  const [categories, projects] = await Promise.all([list<Category>('categories', ['sort_order', 'category_id']), list<Project>('projects', ['id'])])
  return { categories, projects }
}

function DeleteCategory({ category, others, count, onClose, onDone }: { category: Category; others: Category[]; count: number; onClose: () => void; onDone: () => void }) {
  const notify = useToast()
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    try {
      await rpc('delete_category', { p_id: category.category_id, p_reassign_to: target ? Number(target) : null })
      notify.success(`${category.name} was deleted.`)
      onDone()
    } catch (error) {
      notify.error(describeError(error))
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog title="Delete category?" confirmLabel="Delete category" busy={busy} disabled={count > 0 && !target} onConfirm={() => void confirm()} onClose={onClose}>
      <p>
        <strong>{category.name}</strong> will be permanently removed.
      </p>
      {count === 0 ? (
        <p>No projects use it, so nothing else changes.</p>
      ) : (
        <>
          <Notice tone="warning">{plural(count, 'project')} still in this category. Move them before deleting.</Notice>
          <Select label="Move projects to" value={target} onChange={(event) => setTarget(event.target.value)}>
            <option value="">Choose a category…</option>
            {others.map((item) => (
              <option key={item.category_id} value={item.category_id}>
                {item.name}
              </option>
            ))}
          </Select>
        </>
      )}
    </ConfirmDialog>
  )
}

export function CategoriesPage() {
  const { data, error, loading, reload } = useLoad(load)
  const [params] = useSearchParams()
  const count = (category: Category) => data?.projects.filter((project) => project.category_id === category.category_id).length ?? 0

  return (
    <Collection<Category>
      noun="category"
      header={{ eyebrow: 'Organise work', title: 'Project', accent: 'categories.', description: 'Visible categories appear on the Categories page. The order here is the order visitors see.' }}
      autoOpen={params.get('new') === '1'}
      rows={data?.categories}
      loading={loading}
      error={error}
      reload={reload}
      reorder="categories"
      rowId={(category) => category.category_id}
      rowTitle={(category) => category.name}
      search={(category) => `${category.name} ${category.description ?? ''}`}
      filter={{ label: 'Visibility', options: [{ value: 'visible', label: 'Visible' }, { value: 'hidden', label: 'Hidden' }], match: (category, value) => category.is_visible === (value === 'visible') }}
      columns={[
        {
          label: 'Name',
          grow: true,
          sort: (category) => category.name,
          render: (category) => (
            <span>
              <strong>{category.name}</strong>
              <small>/{category.slug}</small>
            </span>
          ),
        },
        { label: 'Description', render: (category) => category.description ?? '—' },
        { label: 'Projects', sort: count, render: count },
        { label: 'Visibility', render: (category) => <Badge tone={category.is_visible ? 'Visible' : 'Hidden'}>{category.is_visible ? 'Visible' : 'Hidden'}</Badge> },
      ]}
      fields={FIELDS}
      defaults={{ is_visible: true }}
      validate={(values, row) => {
        const slug = text(values.slug) || slugify(text(values.name))
        const others = (data?.categories ?? []).filter((item) => item.category_id !== row?.category_id)
        const errors: Record<string, string> = {}
        if (others.some((item) => item.name.toLowerCase() === text(values.name).trim().toLowerCase())) errors.name = 'A category with this name already exists.'
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens.'
        else if (others.some((item) => item.slug === slug)) errors.slug = 'Another category already uses this slug.'
        return errors
      }}
      save={async (values, row) => {
        const record = { ...fromValues(FIELDS, values), slug: orNull(values.slug) ?? slugify(text(values.name)) }
        if (row) await updateRow('categories', 'category_id', row.category_id, record)
        else await insertRow('categories', { ...record, sort_order: Math.max(0, ...(data?.categories ?? []).map((item) => item.sort_order)) + 1 })
      }}
      deleteDialog={(category, close) => (
        <DeleteCategory
          category={category}
          others={(data?.categories ?? []).filter((item) => item.category_id !== category.category_id)}
          count={count(category)}
          onClose={close}
          onDone={() => {
            close()
            reload()
          }}
        />
      )}
    />
  )
}
