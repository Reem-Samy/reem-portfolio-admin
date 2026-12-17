import type { Row } from '../lib/types'
import type { FieldDef } from './fields'

export const BASIC_FIELDS: FieldDef[] = [
  { name: 'title', label: 'Project title', type: 'text', required: true, max: 120 },
  { name: 'slug', label: 'Slug', type: 'text', required: true, max: 80, hint: 'The web address: reem-samy.com/projects/your-slug. Changing it later breaks old links and detaches artwork built into the website.' },
  { name: 'short_description', label: 'Short description', type: 'textarea', max: 300, hint: 'One or two sentences shown on cards.' },
  { name: 'description', label: 'Full description', type: 'textarea', max: 5000 },
]

export const DETAIL_FIELDS: FieldDef[] = [
  { name: 'project_type', label: 'Project type', type: 'text', max: 80, hint: 'For example: UI/UX Design' },
  { name: 'project_role', label: 'Your role', type: 'text', max: 120 },
  { name: 'duration', label: 'Duration', type: 'text', max: 60 },
  { name: 'project_date', label: 'Project date', type: 'date' },
  { name: 'objectives', label: 'Objectives', type: 'textarea', max: 2000 },
  { name: 'target_audience', label: 'Target audience', type: 'textarea', max: 1000 },
  { name: 'contributions', label: 'Contributions', type: 'textarea', max: 2000, hint: 'Separate items with commas.' },
  { name: 'deliverables', label: 'Deliverables', type: 'textarea', max: 2000, hint: 'Separate items with commas.' },
  { name: 'outcomes', label: 'Outcome', type: 'textarea', max: 2000 },
]

export const MEDIA_FIELDS = (folder: string): FieldDef[] => [
  { name: 'thumbnail_url', label: 'Thumbnail (cover)', type: 'file', folder, hint: 'Used on project cards and lists.' },
  { name: 'image', label: 'Preview image', type: 'file', folder, hint: 'The large image at the top of the project page.' },
]

export const LINK_FIELDS: FieldDef[] = [
  { name: 'live_url', label: 'Live site', type: 'url' },
  { name: 'behance_url', label: 'Behance', type: 'url' },
  { name: 'github_url', label: 'GitHub', type: 'url' },
]

export const ALL_FIELDS = [...BASIC_FIELDS, ...DETAIL_FIELDS, ...MEDIA_FIELDS('projects'), ...LINK_FIELDS]

export const EMPTY_PROJECT: Row = { status: 'Draft', is_featured: false, sort_order: 0 }
