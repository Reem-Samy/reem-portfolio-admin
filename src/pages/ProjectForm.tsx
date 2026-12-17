import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { FieldSet } from '../features/FieldSet'
import { fromValues, toValues, validateFields, type Errors } from '../features/fields'
import { GalleryEditor, type GalleryItem } from '../features/GalleryEditor'
import { ALL_FIELDS, BASIC_FIELDS, DETAIL_FIELDS, EMPTY_PROJECT, LINK_FIELDS, MEDIA_FIELDS } from '../features/projectForm'
import { describeError, rpc } from '../lib/api'
import { fetchCatalog, type Catalog } from '../lib/catalog'
import { slugify, text } from '../lib/format'
import { bundledGallery, resolveUrl } from '../lib/media'
import type { Project, ProjectStatus, Row } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Button, ButtonLink } from '../ui/Button'
import { EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../ui/Feedback'
import { Chips, Input, Select, Switch } from '../ui/Fields'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

function Editor({ catalog, project }: { catalog: Catalog; project: Project | null }) {
  const navigate = useNavigate()
  const notify = useToast()
  const [initial] = useState(() => {
    const values: Row = {
      ...toValues(ALL_FIELDS, project, EMPTY_PROJECT),
      category_id: text(project?.category_id),
      status: project?.status ?? 'Draft',
      is_featured: project?.is_featured ?? false,
      sort_order: text(project?.sort_order ?? catalog.projects.length + 1),
    }
    return {
      values,
      tools: project ? catalog.projectTools.filter((link) => link.project_id === project.id).map((link) => link.tool_id) : [],
      gallery: catalog.images
        .filter((image) => image.project_id === project?.id)
        .map((image): GalleryItem => ({ key: String(image.image_id), image_id: image.image_id, image_url: image.image_url, alt_text: image.alt_text ?? '' })),
    }
  })
  const [values, setValues] = useState(initial.values)
  const [tools, setTools] = useState<number[]>(initial.tools)
  const [gallery, setGallery] = useState<GalleryItem[]>(initial.gallery)
  const [slugTouched, setSlugTouched] = useState(Boolean(project))
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState('')
  const [saving, setSaving] = useState<ProjectStatus | null>(null)
  const [uploading, setUploading] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const dirty = JSON.stringify([values, tools, gallery]) !== JSON.stringify([initial.values, initial.tools, initial.gallery])
  const slug = text(values.slug)
  const taken = catalog.projects.some((item) => item.slug === slug && item.id !== project?.id)
  const folder = slug || 'projects'
  const bundled = project ? bundledGallery(project.slug) : []

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const change = (name: string, value: unknown) => {
    setValues((current) => {
      const next = { ...current, [name]: value }
      if (name === 'title' && !slugTouched) next.slug = slugify(text(value))
      return next
    })
    if (name === 'slug') setSlugTouched(true)
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const save = async (status: ProjectStatus) => {
    const problems = validateFields(ALL_FIELDS.map((field) => (field.type === 'file' ? { ...field, type: 'text' } : field)), values)
    if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) problems.slug = 'Use lowercase letters, numbers and single hyphens.'
    else if (taken) problems.slug = 'Another project already uses this slug.'
    if (status === 'Published') {
      if (!text(values.category_id)) problems.category_id = 'Choose a category before publishing.'
      if (!text(values.short_description).trim()) problems.short_description = 'Add a short description before publishing.'
    }
    setErrors(problems)
    if (Object.keys(problems).length) {
      setFailure(`Fix ${Object.keys(problems).length === 1 ? 'the highlighted field' : 'the highlighted fields'} to continue.`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setFailure('')
    setSaving(status)
    const record = {
      ...fromValues(ALL_FIELDS, values),
      category_id: text(values.category_id) ? Number(values.category_id) : null,
      status,
      is_featured: Boolean(values.is_featured),
      sort_order: Number(values.sort_order) || 0,
    }
    const kept = new Set(gallery.map((item) => item.image_id))
    try {
      await rpc('save_project', {
        p_id: project?.id ?? null,
        p_project: record,
        p_tool_ids: tools,
        p_images: gallery.map((item) => ({ image_id: item.image_id ?? null, image_url: item.image_url, alt_text: item.alt_text.trim() || null })),
        p_remove_image_ids: initial.gallery.filter((item) => !kept.has(item.image_id)).map((item) => item.image_id),
      })
      notify.success(status === 'Published' ? `${text(values.title)} is published.` : `${text(values.title)} was saved as ${status.toLowerCase()}.`)
      void navigate('/projects')
    } catch (error) {
      setFailure(describeError(error))
      setSaving(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const props = { values, errors, onChange: change }
  const current = text(values.status) as ProjectStatus

  return (
    <>
      <PageHeader
        eyebrow={project ? 'Edit project' : 'New project'}
        title={project ? project.title : 'Add a'}
        accent={project ? undefined : 'project.'}
        description="Saved changes appear on reem-samy.com the next time a page loads."
        actions={
          <>
            {project && (
              <ButtonLink to={`/projects/${project.id}`} variant="ghost" icon="eye">
                Preview
              </ButtonLink>
            )}
            <Button variant="ghost" onClick={() => (dirty ? setLeaving(true) : void navigate('/projects'))}>
              Back to projects
            </Button>
          </>
        }
      />
      {failure && <Notice tone="error">{failure}</Notice>}
      <form
        className="editor"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void save(current)
        }}
      >
        <div className="editor-main">
          <section className="panel">
            <h2>Basics</h2>
            <FieldSet fields={BASIC_FIELDS} {...props} />
          </section>
          <section className="panel">
            <h2>Images</h2>
            <FieldSet fields={MEDIA_FIELDS(folder)} {...props} />
            <h3>Project gallery</h3>
            <GalleryEditor items={gallery} onChange={setGallery} folder={folder} onBusy={setUploading} />
            {bundled.length > 0 && (
              <details className="bundled">
                <summary>{bundled.length} screens built into the website also appear on this project</summary>
                <ul className="gallery">
                  {bundled.map((asset) => (
                    <li key={asset.path}>
                      <img src={resolveUrl(asset.path) ?? ''} alt="" loading="lazy" />
                    </li>
                  ))}
                </ul>
                <p className="field-hint">These ship with the website’s code and are changed there.</p>
              </details>
            )}
          </section>
          <section className="panel">
            <h2>Project details</h2>
            <FieldSet fields={DETAIL_FIELDS} {...props} />
          </section>
          <section className="panel">
            <h2>Links</h2>
            <FieldSet fields={LINK_FIELDS} {...props} />
          </section>
        </div>

        <aside className="editor-side">
          <section className="panel">
            <h2>Publishing</h2>
            <Select label="Status" value={current} onChange={(event) => change('status', event.target.value)}>
              <option>Draft</option>
              <option>Published</option>
              <option>Archived</option>
            </Select>
            <Select label="Category" value={text(values.category_id)} error={errors.category_id} onChange={(event) => change('category_id', event.target.value)}>
              <option value="">Uncategorised</option>
              {catalog.categories.map((category) => (
                <option key={category.category_id} value={category.category_id}>
                  {category.name}
                  {category.is_visible ? '' : ' (hidden)'}
                </option>
              ))}
            </Select>
            <Switch label="Featured" hint="Shown in the home page selection." checked={Boolean(values.is_featured)} onChange={(next) => change('is_featured', next)} />
            <Input label="Display order" type="number" min={0} value={text(values.sort_order)} onChange={(event) => change('sort_order', event.target.value)} />
          </section>
          <section className="panel">
            <Chips label="Tools used" options={catalog.tools.map((tool) => ({ value: tool.tool_id, label: tool.name }))} selected={tools} onChange={setTools} />
          </section>
          <div className="editor-actions">
            {uploading && <p className="field-hint">Waiting for uploads to finish…</p>}
            <Button variant="outline" busy={saving === 'Draft'} disabled={uploading || Boolean(saving)} onClick={() => void save('Draft')}>
              Save as draft
            </Button>
            <Button icon="check" busy={saving === 'Published'} disabled={uploading || Boolean(saving)} onClick={() => void save('Published')}>
              {current === 'Published' && project ? 'Update published' : 'Publish project'}
            </Button>
            {current === 'Archived' && (
              <Button variant="ghost" icon="archive" busy={saving === 'Archived'} disabled={uploading || Boolean(saving)} onClick={() => void save('Archived')}>
                Save as archived
              </Button>
            )}
          </div>
        </aside>
      </form>
      {leaving && (
        <ConfirmDialog title="Leave without saving?" confirmLabel="Discard changes" onConfirm={() => void navigate('/projects')} onClose={() => setLeaving(false)}>
          <p>Your edits to this project have not been saved.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

export function ProjectFormPage() {
  const { id } = useParams()
  const { data, error, loading, reload } = useLoad(fetchCatalog, id ?? 'new')
  if (loading) return <Skeleton rows={6} height={90} />
  if (error || !data) return <ErrorState message={error ?? ''} onRetry={reload} />
  const project = id ? (data.projects.find((item) => String(item.id) === id) ?? null) : null
  if (id && !project) {
    return (
      <EmptyState title="Project not found" action={<ButtonLink to="/projects">Back to projects</ButtonLink>}>
        It may have been deleted.
      </EmptyState>
    )
  }
  return <Editor key={project?.id ?? 'new'} catalog={data} project={project} />
}
