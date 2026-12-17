import { useState } from 'react'
import { EditorDrawer } from '../features/EditorDrawer'
import { fromValues, toValues, type FieldDef } from '../features/fields'
import { list, updateRow } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { Button } from '../ui/Button'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../ui/Feedback'
import { SearchBox } from '../ui/Fields'

interface Content {
  id: number
  page_key: string
  section_key: string
  title: string | null
  body: string | null
  sort_order: number
}

const SHAPES: Record<string, { name: string; hint: string; fields: FieldDef[] }> = {
  hero: {
    name: 'Page heading',
    hint: 'The browser tab title and the large heading.',
    fields: [
      { name: 'title', label: 'Browser tab title', type: 'text', required: true, max: 120 },
      { name: 'body', label: 'Heading', type: 'text', required: true, max: 120, wide: true },
    ],
  },
  intro: { name: 'Introduction', hint: 'The paragraph under the heading.', fields: [{ name: 'body', label: 'Text', type: 'textarea', required: true, max: 600 }] },
  objective: { name: 'Career objective', hint: 'Opening paragraph of the resume.', fields: [{ name: 'body', label: 'Text', type: 'textarea', required: true, max: 800 }] },
  skills: { name: 'Resume skills', hint: 'One skill per line.', fields: [{ name: 'body', label: 'Skills', type: 'textarea', required: true, max: 1500 }] },
  marquee: { name: 'Scrolling strip', hint: 'One item per line.', fields: [{ name: 'body', label: 'Items', type: 'textarea', required: true, max: 1000 }] },
}

const shape = (row: Content) =>
  SHAPES[row.section_key] ?? {
    name: row.section_key,
    hint: '',
    fields: [
      { name: 'title', label: 'Title', type: 'text', max: 160 },
      { name: 'body', label: 'Text', type: 'textarea', max: 2000 },
    ] satisfies FieldDef[],
  }

const TAB_ONLY = ['resume']

const fieldsFor = (row: Content) => shape(row).fields.filter((field) => !(row.section_key === 'hero' && TAB_ONLY.includes(row.page_key) && field.name === 'body'))

const editable = (row: Content) => !(row.page_key === 'home' && row.section_key === 'hero')

const pageName = (key: string) => key.replace(/-/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase())

export function ContentPage() {
  const { data, error, loading, reload } = useLoad(() => list<Content>('site_content', ['sort_order', 'id']))
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Content | null>(null)
  const found = (data ?? []).filter(editable).filter((row) => `${row.page_key} ${row.title ?? ''} ${row.body ?? ''}`.toLowerCase().includes(query.toLowerCase()))
  const groups = [...new Set(found.map((row) => row.page_key))]

  return (
    <>
      <PageHeader eyebrow="Words on the website" title="Website" accent="content." description="Headings and introductions. Layout and animation stay exactly as designed." />
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Search pages and text" />
      </div>
      {loading && <Skeleton rows={6} height={76} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && found.length === 0 && <EmptyState title="Nothing matches">Try a different search.</EmptyState>}
      <div className="content-grid">
        {groups.map((page) => (
          <section key={page} className="panel">
            <h2>{pageName(page)}</h2>
            <ul className="feed">
              {found
                .filter((row) => row.page_key === page)
                .map((row) => (
                  <li key={row.id}>
                    <span className="content-text">
                      <small>{shape(row).name}</small>
                      {TAB_ONLY.includes(row.page_key) && row.section_key === 'hero' ? row.title : row.body}
                    </span>
                    <Button variant="ghost" size="sm" icon="edit" onClick={() => setEditing(row)} aria-label={`Edit ${shape(row).name} of ${pageName(page)}`}>
                      Edit
                    </Button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      {editing && (
        <EditorDrawer
          title={`${pageName(editing.page_key)}: ${shape(editing).name}`}
          fields={fieldsFor(editing)}
          initial={toValues(fieldsFor(editing), editing)}
          success="Content saved."
          onSave={async (values) => {
            await updateRow('site_content', 'id', editing.id, fromValues(fieldsFor(editing), values))
            reload()
          }}
          onClose={() => setEditing(null)}
        >
          <p className="field-hint panel-action">{shape(editing).hint}</p>
        </EditorDrawer>
      )}
    </>
  )
}
