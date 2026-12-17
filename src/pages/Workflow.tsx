import { useState } from 'react'
import type { FieldDef } from '../features/fields'
import { SimpleCollection, type Ordered } from '../features/SimpleCollection'

interface Step extends Ordered {
  title: string
  description: string | null
  tags: string[] | null
  section: 'services' | 'overview'
  step_number: number
}

const FIELDS: FieldDef[] = [
  { name: 'title', label: 'Step title', type: 'text', required: true, max: 60 },
  { name: 'description', label: 'Description', type: 'textarea', required: true, max: 500 },
  { name: 'tags', label: 'Tags', type: 'lines', hint: 'One per line.' },
  { name: 'icon_path', label: 'Icon outline (SVG path)', type: 'text', max: 2000, hint: 'Optional. Path data drawn on a 24 by 24 grid.' },
  { name: 'image_url', label: 'Visual', type: 'file', folder: 'workflow' },
]

export function WorkflowPage() {
  const [section, setSection] = useState<Step['section']>('services')
  return (
    <SimpleCollection<Step>
      key={section}
      table="process_steps"
      noun="step"
      header={{ eyebrow: 'Design process', title: 'How you', accent: 'work.', description: 'The numbered process on the Services page. Use the arrows to change the order.' }}
      where={(step) => step.section === section}
      rowTitle={(step) => step.title}
      search={(step) => `${step.title} ${step.description ?? ''}`}
      fields={FIELDS}
      extra={(_, steps) => (steps.some((step) => step.section === section) ? { section } : { section, step_number: section === 'services' ? 101 : 1 })}
      toolbar={
        <span className="segmented" role="group" aria-label="Process">
          <button type="button" aria-pressed={section === 'services'} onClick={() => setSection('services')}>
            Services page
          </button>
          <button type="button" aria-pressed={section === 'overview'} onClick={() => setSection('overview')}>
            Short version
          </button>
        </span>
      }
      columns={[
        { label: 'Step', grow: true, render: (step) => <strong>{step.title}</strong> },
        { label: 'Description', render: (step) => step.description },
        { label: 'Tags', render: (step) => <span className="tags">{step.tags?.map((tag) => <span key={tag}>{tag}</span>)}</span> },
      ]}
      footnote={section === 'overview' ? <p className="field-hint footnote">The short version is stored for reference and is not currently displayed on the website.</p> : null}
    />
  )
}
