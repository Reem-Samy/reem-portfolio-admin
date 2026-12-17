import { useState, type FormEvent } from 'react'
import { FieldSet } from '../features/FieldSet'
import { fromValues, toValues, validateFields, type Errors, type FieldDef } from '../features/fields'
import { SimpleCollection, type Ordered } from '../features/SimpleCollection'
import { describeError, list, updateRow } from '../lib/api'
import { IMAGE_TYPES, resolveUrl } from '../lib/media'
import type { Row, SiteProfile } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Button, ExternalButton } from '../ui/Button'
import { EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../ui/Feedback'
import { useToast } from '../ui/toast-context'

const PERSONAL: FieldDef[] = [
  { name: 'full_name', label: 'Full name', type: 'text', required: true, max: 100 },
  { name: 'professional_title', label: 'Professional title', type: 'text', max: 160 },
  { name: 'short_bio', label: 'Short introduction', type: 'textarea', max: 400, hint: 'Used where space is small.' },
  { name: 'bio', label: 'About me', type: 'textarea', max: 3000, hint: 'Leave an empty line between paragraphs.' },
]

const CONTACT: FieldDef[] = [
  { name: 'email', label: 'Public email', type: 'email', max: 255 },
  { name: 'phone', label: 'Public phone', type: 'text', max: 40, hint: 'Leave empty to keep it private.' },
  { name: 'location', label: 'Location', type: 'text', max: 100 },
]

const FILES: FieldDef[] = [
  { name: 'profile_image_url', label: 'Portrait', type: 'file', folder: 'profile', accept: IMAGE_TYPES, hint: 'Leave empty to keep the portrait built into the website.' },
  { name: 'cv_url', label: 'Downloadable resume (PDF)', type: 'file', folder: 'resume', accept: 'application/pdf' },
]

const FIELDS = [...PERSONAL, ...CONTACT, ...FILES]

const TIMELINE: FieldDef[] = [
  { name: 'entry_type', label: 'Type', type: 'select', required: true, options: ['Education', 'Experience', 'Milestone'].map((value) => ({ value, label: value })) },
  { name: 'title', label: 'Title', type: 'text', required: true, max: 120 },
  { name: 'organization', label: 'Organisation', type: 'text', max: 120 },
  { name: 'description', label: 'Description', type: 'textarea', max: 600 },
  { name: 'start_date', label: 'Start date', type: 'date' },
  { name: 'end_date', label: 'End date', type: 'date', show: (values) => !values.is_current },
  { name: 'is_current', label: 'Still ongoing', type: 'switch' },
  { name: 'period_label', label: 'Period as displayed', type: 'text', max: 40, hint: 'For example: 2023 - Present' },
  { name: 'marker', label: 'Timeline marker', type: 'text', max: 10, hint: 'A year, or a word such as Now.' },
  { name: 'show_on_about', label: 'Show on the About journey', type: 'switch' },
  { name: 'show_on_resume', label: 'Show on the resume', type: 'switch' },
  { name: 'resume_title', label: 'Resume title', type: 'text', max: 120, hint: 'Only if different from the title.', show: (values) => Boolean(values.show_on_resume) },
  { name: 'resume_organization', label: 'Resume organisation', type: 'text', max: 120, show: (values) => Boolean(values.show_on_resume) },
  { name: 'resume_period_label', label: 'Resume period', type: 'text', max: 40, show: (values) => Boolean(values.show_on_resume) },
]

interface Entry extends Ordered {
  entry_type: string
  title: string
  organization: string | null
  description: string | null
  period_label: string | null
  show_on_about: boolean
  show_on_resume: boolean
}

function ProfileForm({ profile, onSaved }: { profile: SiteProfile; onSaved: () => void }) {
  const [initial, setInitial] = useState<Row>(() => toValues(FIELDS, profile))
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const notify = useToast()
  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const change = (name: string, value: unknown) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    const problems = validateFields(FIELDS.map((field) => (field.type === 'file' ? { ...field, type: 'text' } : field)), values)
    setErrors(problems)
    setFailure(Object.keys(problems).length ? 'Check the highlighted fields.' : '')
    if (Object.keys(problems).length) return
    setBusy(true)
    try {
      await updateRow('site_profile', 'id', profile.id, { ...fromValues(FIELDS, values), updated_at: new Date().toISOString() })
      setInitial(values)
      notify.success('Profile saved.')
      onSaved()
    } catch (error) {
      setFailure(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  const props = { values, errors, onChange: change }
  const resume = resolveUrl(profile.cv_url)

  return (
    <form className="stack" onSubmit={(event) => void save(event)} noValidate>
      {failure && <Notice tone="error">{failure}</Notice>}
      <section className="panel">
        <h2>Personal information</h2>
        <FieldSet fields={PERSONAL} {...props} />
      </section>
      <section className="panel">
        <h2>Contact details</h2>
        <FieldSet fields={CONTACT} {...props} />
      </section>
      <section className="panel">
        <h2>Portrait & resume</h2>
        <FieldSet fields={FILES} {...props} />
        {resume && (
          <p className="panel-action">
            <ExternalButton href={resume} size="sm" icon="download">
              Open current resume
            </ExternalButton>
          </p>
        )}
      </section>
      <div className="save-bar">
        <span className="field-hint">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
        <Button type="submit" icon="check" busy={busy} disabled={!dirty}>
          Save profile
        </Button>
      </div>
    </form>
  )
}

export function ProfilePage() {
  const { data, error, loading, reload } = useLoad(() => list<SiteProfile>('site_profile', ['id']))
  const [tab, setTab] = useState<'profile' | 'timeline'>('profile')

  return (
    <>
      <PageHeader eyebrow="About you" title="Profile &" accent="about." description="Your details, portrait, resume file and the journey shown on the website." />
      <div className="toolbar">
        <span className="segmented" role="group" aria-label="Section">
          <button type="button" aria-pressed={tab === 'profile'} onClick={() => setTab('profile')}>
            Profile
          </button>
          <button type="button" aria-pressed={tab === 'timeline'} onClick={() => setTab('timeline')}>
            Timeline
          </button>
        </span>
      </div>
      {tab === 'profile' ? (
        loading ? (
          <Skeleton rows={4} height={120} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : data?.[0] ? (
          <ProfileForm profile={data[0]} onSaved={reload} />
        ) : (
          <EmptyState title="No profile record">The database has no profile row yet.</EmptyState>
        )
      ) : (
        <SimpleCollection<Entry>
          table="timeline_entries"
          noun="entry"
          rowTitle={(entry) => entry.title}
          search={(entry) => `${entry.title} ${entry.organization ?? ''} ${entry.description ?? ''}`}
          filter={{ label: 'Type', options: ['Education', 'Experience', 'Milestone'].map((value) => ({ value, label: value })), match: (entry, value) => entry.entry_type === value }}
          fields={TIMELINE}
          defaults={{ entry_type: 'Experience', show_on_about: true }}
          columns={[
            {
              label: 'Entry',
              grow: true,
              render: (entry) => (
                <span>
                  <strong>{entry.title}</strong>
                  <small>{entry.organization}</small>
                </span>
              ),
            },
            { label: 'Type', render: (entry) => entry.entry_type },
            { label: 'Period', render: (entry) => entry.period_label ?? '—' },
            {
              label: 'Shown on',
              render: (entry) => (
                <span className="tags">
                  {entry.show_on_about && <span>About</span>}
                  {entry.show_on_resume && <span>Resume</span>}
                  {!entry.show_on_about && !entry.show_on_resume && '—'}
                </span>
              ),
            },
          ]}
        />
      )}
    </>
  )
}
