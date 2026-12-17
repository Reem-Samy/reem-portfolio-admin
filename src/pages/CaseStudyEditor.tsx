import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { insertRow, describeError, list, updateRow } from '../lib/api'
import { fromLines } from '../features/fields'
import { orNull } from '../lib/format'
import { bundledGallery, resolveUrl } from '../lib/media'
import type { CaseStudy, Persona, Project, ProjectImage } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Button, ButtonLink, IconButton } from '../ui/Button'
import { EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../ui/Feedback'
import { Input, Textarea } from '../ui/Fields'
import { ConfirmDialog, Modal } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

const SECTIONS = [
  { key: 'problem', label: 'Challenge', hint: 'The problem the project set out to solve.' },
  { key: 'research', label: 'Research', hint: 'What you learned and how.' },
  { key: 'goals', label: 'Goals', hint: 'What a good result looks like.' },
  { key: 'user_flow', label: 'User flow', hint: 'For example: Home → Browse → Book → Confirm' },
  { key: 'wireframes', label: 'Wireframes', hint: 'How the layout was planned.' },
  { key: 'visual_identity', label: 'Visual identity', hint: 'Colour, type and art direction.' },
  { key: 'final_design', label: 'Solution', hint: 'The final design and how it answers the challenge.' },
  { key: 'learnings', label: 'Outcomes & learnings', hint: 'What changed and what you took away.' },
] as const

type Key = (typeof SECTIONS)[number]['key']

interface Draft {
  key: number
  name: string
  role: string
  quote: string
  goals: string
  frustrations: string
  needs: string
}

const toDraft = (persona: Persona, index: number): Draft => ({
  key: index,
  name: persona.name ?? '',
  role: persona.role ?? '',
  quote: persona.quote ?? '',
  goals: (persona.goals?.length ? persona.goals : persona.goal ? [persona.goal] : []).join('\n'),
  frustrations: (persona.frustrations ?? []).join('\n'),
  needs: persona.needs ?? '',
})

const toPersona = (draft: Draft): Persona => ({
  name: draft.name.trim(),
  role: draft.role.trim(),
  quote: draft.quote.trim(),
  goals: fromLines(draft.goals),
  frustrations: fromLines(draft.frustrations),
  needs: draft.needs.trim(),
})

function Editor({ project, study, images }: { project: Project; study: CaseStudy | null; images: ProjectImage[] }) {
  const navigate = useNavigate()
  const notify = useToast()
  const [initial] = useState(() => ({
    text: Object.fromEntries(SECTIONS.map((section) => [section.key, study?.[section.key] ?? ''])) as Record<Key, string>,
    personas: (study?.personas ?? []).map(toDraft),
  }))
  const [values, setValues] = useState(initial.text)
  const [personas, setPersonas] = useState(initial.personas)
  const [preview, setPreview] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const changedSections = SECTIONS.filter((section) => values[section.key].trim() !== initial.text[section.key].trim()).map((section) => section.key)
  const personasChanged = JSON.stringify(personas.map(toPersona)) !== JSON.stringify(initial.personas.map(toPersona))
  const dirty = changedSections.length > 0 || personasChanged
  const gallery = [...images.map((image) => resolveUrl(image.image_url)), ...bundledGallery(project.slug).map((asset) => asset.path)]

  const save = async () => {
    if (personas.some((persona) => !persona.name.trim())) return setFailure('Every persona needs a name.')
    if (!SECTIONS.some((section) => values[section.key].trim()) && !personas.length) return setFailure('Write at least one section before saving.')
    setFailure('')
    setBusy(true)
    const record = {
      ...Object.fromEntries(SECTIONS.map((section) => [section.key, orNull(values[section.key])])),
      personas: personas.length ? personas.map(toPersona) : null,
      edited_fields: [...new Set([...(study?.edited_fields ?? []), ...changedSections, ...(personasChanged ? ['personas'] : [])])],
      updated_at: new Date().toISOString(),
    }
    try {
      if (study) await updateRow('project_case_studies', 'id', study.id, record)
      else await insertRow('project_case_studies', { ...record, project_id: project.id })
      notify.success('Case study saved.')
      void navigate('/case-studies')
    } catch (error) {
      setFailure(describeError(error))
      setBusy(false)
    }
  }

  const update = (key: number, name: keyof Draft, value: string) => setPersonas((current) => current.map((item) => (item.key === key ? { ...item, [name]: value } : item)))

  return (
    <>
      <PageHeader
        eyebrow={study ? 'Edit case study' : 'New case study'}
        title={project.title}
        actions={
          <>
            <Button variant="ghost" onClick={() => (dirty ? setLeaving(true) : void navigate('/case-studies'))}>
              Back
            </Button>
            <Button variant="outline" icon="eye" onClick={() => setPreview(true)}>
              Preview
            </Button>
            <Button icon="check" busy={busy} onClick={() => void save()}>
              Save case study
            </Button>
          </>
        }
      />
      {failure && <Notice tone="error">{failure}</Notice>}
      <Notice>If the website has a designed case study for this project, only the sections you change here replace its text. Otherwise the page is built from what you write.</Notice>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <section className="panel">
          <h2>Story</h2>
          <div className="form-grid">
            {SECTIONS.map((section) => (
              <Textarea key={section.key} wide label={section.label} hint={section.hint} maxLength={4000} value={values[section.key]} onChange={(event) => setValues({ ...values, [section.key]: event.target.value })} />
            ))}
          </div>
        </section>
        <section className="panel">
          <h2>Personas</h2>
          <div className="stack">
            {personas.map((persona, index) => (
              <fieldset key={persona.key} className="persona">
                <legend>Persona {index + 1}</legend>
                <IconButton icon="trash" tone="danger" label={`Remove persona ${index + 1}`} onClick={() => setPersonas((current) => current.filter((item) => item.key !== persona.key))} />
                <div className="form-grid">
                  <Input label="Name" required value={persona.name} onChange={(event) => update(persona.key, 'name', event.target.value)} />
                  <Input label="Who they are" value={persona.role} onChange={(event) => update(persona.key, 'role', event.target.value)} />
                  <Input label="Quote" wide value={persona.quote} onChange={(event) => update(persona.key, 'quote', event.target.value)} />
                  <Textarea label="Goals (one per line)" value={persona.goals} onChange={(event) => update(persona.key, 'goals', event.target.value)} />
                  <Textarea label="Frustrations (one per line)" value={persona.frustrations} onChange={(event) => update(persona.key, 'frustrations', event.target.value)} />
                  <Textarea label="Needs" wide value={persona.needs} onChange={(event) => update(persona.key, 'needs', event.target.value)} />
                </div>
              </fieldset>
            ))}
            <Button variant="outline" size="sm" icon="plus" onClick={() => setPersonas((current) => [...current, toDraft({ name: '', role: '' }, Math.max(-1, ...current.map((item) => item.key)) + 1)])}>
              Add persona
            </Button>
          </div>
        </section>
        <section className="panel">
          <h2>Visual assets</h2>
          {gallery.length === 0 && <p className="muted">This project has no gallery images yet.</p>}
          <ul className="preview-gallery">
            {gallery.slice(0, 8).map((source) => (
              <li key={source}>
                <img src={source ?? ''} alt="" loading="lazy" />
              </li>
            ))}
          </ul>
          <p className="field-hint">Case study visuals come from the project gallery.</p>
          <ButtonLink to={`/projects/${project.id}/edit`} variant="ghost" size="sm" icon="media">
            Manage project images
          </ButtonLink>
        </section>
      </form>
      {preview && (
        <Modal title={`Preview: ${project.title}`} wide onClose={() => setPreview(false)}>
          <div className="preview">
            {SECTIONS.filter((section) => values[section.key].trim()).map((section) => (
              <section key={section.key} className="preview-section">
                <h2>{section.label}</h2>
                <p>{values[section.key]}</p>
              </section>
            ))}
            {personas.length > 0 && (
              <section className="preview-section">
                <h2>Personas</h2>
                <ul className="persona-cards">
                  {personas.map(toPersona).map((persona, index) => (
                    <li key={index} className="panel">
                      <h3>{persona.name || 'Unnamed'}</h3>
                      <p className="muted">{persona.role}</p>
                      {persona.quote && <p>“{persona.quote}”</p>}
                      {persona.goals!.length > 0 && <p>Goals: {persona.goals!.join(' · ')}</p>}
                      {persona.frustrations!.length > 0 && <p>Frustrations: {persona.frustrations!.join(' · ')}</p>}
                      {persona.needs && <p>Needs: {persona.needs}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </Modal>
      )}
      {leaving && (
        <ConfirmDialog title="Leave without saving?" confirmLabel="Discard changes" onConfirm={() => void navigate('/case-studies')} onClose={() => setLeaving(false)}>
          <p>Your edits to this case study have not been saved.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

export function CaseStudyEditorPage() {
  const { projectId } = useParams()
  const { data, error, loading, reload } = useLoad(async () => {
    const [projects, studies, images] = await Promise.all([list<Project>('projects', ['id']), list<CaseStudy>('project_case_studies', ['id']), list<ProjectImage>('project_images', ['sort_order', 'image_id'])])
    return { projects, studies, images }
  }, projectId)
  if (loading) return <Skeleton rows={5} height={100} />
  if (error || !data) return <ErrorState message={error ?? ''} onRetry={reload} />
  const project = data.projects.find((item) => String(item.id) === projectId)
  if (!project) {
    return (
      <EmptyState title="Project not found" action={<ButtonLink to="/case-studies">Back to case studies</ButtonLink>}>
        It may have been deleted.
      </EmptyState>
    )
  }
  return <Editor key={project.id} project={project} study={data.studies.find((item) => item.project_id === project.id) ?? null} images={data.images.filter((image) => image.project_id === project.id)} />
}
