import { Collection } from '../features/Collection'
import { fromLines, fromValues, toValues, type FieldDef } from '../features/fields'
import { deleteRow, list, rpc } from '../lib/api'
import { ART_OPTIONS } from '../lib/brands'
import { orNull, text } from '../lib/format'
import type { Row, Tool } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Badge } from '../ui/Feedback'

interface Skill {
  id: number
  name: string
  description: string | null
  section: 'core' | 'soft'
  page_title: string | null
  summary: string | null
  art_key: string | null
  page_items: string[] | null
  show_on_about: boolean
  show_on_page: boolean
  sort_order: number
  page_order: number
}

interface SkillTool {
  skill_id: number
  tool_id: number
  is_primary: boolean
}

async function load() {
  const [skills, tools, links] = await Promise.all([list<Skill>('skills', ['sort_order', 'id']), list<Tool>('tools', ['sort_order', 'tool_id']), list<SkillTool>('skill_tools', ['skill_id', 'tool_id'])])
  return { skills, tools, links }
}

export function SkillsPage() {
  const { data, error, loading, reload } = useLoad(load)
  const toolOptions = data?.tools.map((tool) => ({ value: String(tool.tool_id), label: tool.name }))
  const linked = (skill: Skill, primary?: boolean) => data?.links.filter((link) => link.skill_id === skill.id && (primary === undefined || link.is_primary === primary)) ?? []
  const core = (values: Row) => values.section === 'core'

  const stored: FieldDef[] = [
    { name: 'name', label: 'Name', type: 'text', required: true, max: 80, hint: 'Card title on the About page.' },
    { name: 'section', label: 'Group', type: 'select', required: true, options: [{ value: 'core', label: 'Core skill' }, { value: 'soft', label: 'Soft skill' }] },
    { name: 'description', label: 'About card items', type: 'textarea', max: 400, hint: 'Separate items with commas.', show: core },
    { name: 'page_title', label: 'Skills & Tools title', type: 'text', max: 80, hint: 'Leave empty to use the name.', show: core },
    { name: 'summary', label: 'Skills & Tools summary', type: 'textarea', max: 300 },
    { name: 'page_items', label: 'Skills & Tools items', type: 'lines', hint: 'One per line. Leave empty to reuse the About card items.', show: core },
    { name: 'art_key', label: 'Illustration', type: 'select', options: ART_OPTIONS, hint: 'Artwork drawn by the website.' },
    { name: 'show_on_about', label: 'Show on the About page', type: 'switch' },
    { name: 'show_on_page', label: 'Show on Skills & Tools', type: 'switch' },
    { name: 'page_order', label: 'Position on Skills & Tools', type: 'number' },
  ]
  const fields: FieldDef[] = [
    ...stored,
    { name: 'primary', label: 'Main tools', type: 'chips', options: toolOptions, show: core },
    { name: 'secondary', label: 'Supporting tools', type: 'chips', options: toolOptions, show: core },
  ]

  return (
    <Collection<Skill>
      noun="skill"
      header={{ eyebrow: 'Capabilities', title: 'Skills &', accent: 'strengths.', description: 'Feeds the About cards and the Skills & Tools page. The arrows set the About order.' }}
      rows={data?.skills}
      loading={loading}
      error={error}
      reload={reload}
      reorder="skills"
      rowId={(skill) => skill.id}
      rowTitle={(skill) => skill.name}
      search={(skill) => `${skill.name} ${skill.description ?? ''} ${skill.summary ?? ''}`}
      filter={{ label: 'Group', options: [{ value: 'core', label: 'Core' }, { value: 'soft', label: 'Soft' }], match: (skill, value) => skill.section === value }}
      columns={[
        {
          label: 'Skill',
          grow: true,
          sort: (skill) => skill.name,
          render: (skill) => (
            <span>
              <strong>{skill.name}</strong>
              <small>{skill.section === 'soft' ? skill.summary : skill.description}</small>
            </span>
          ),
        },
        { label: 'Group', sort: (skill) => skill.section, render: (skill) => (skill.section === 'soft' ? 'Soft' : 'Core') },
        { label: 'Tools', render: (skill) => linked(skill).length },
        {
          label: 'Shown on',
          render: (skill) => (
            <span className="tags">
              {skill.show_on_about && <span>About</span>}
              {skill.show_on_page && <span>Skills & Tools</span>}
              {!skill.show_on_about && !skill.show_on_page && <Badge tone="Hidden">Hidden</Badge>}
            </span>
          ),
        },
      ]}
      fields={fields}
      defaults={{ section: 'core', show_on_about: true, show_on_page: true }}
      values={(row) => ({
        ...toValues(stored, row, { section: 'core', show_on_about: true, show_on_page: true, page_order: (data?.skills.length ?? 0) + 1 }),
        primary: row ? linked(row, true).map((link) => String(link.tool_id)) : [],
        secondary: row ? linked(row, false).map((link) => String(link.tool_id)) : [],
      })}
      validate={(values, row): Record<string, string> => {
        const errors: Record<string, string> = {}
        if (data?.skills.some((skill) => skill.id !== row?.id && skill.name.toLowerCase() === text(values.name).trim().toLowerCase())) errors.name = 'This skill already exists.'
        if ((values.primary as string[]).some((id) => (values.secondary as string[]).includes(id))) errors.name = 'A tool cannot be both main and supporting.'
        return errors
      }}
      save={async (values, row) => {
        const items = fromLines(values.page_items)
        await rpc('save_skill', {
          p_id: row?.id ?? null,
          p_skill: {
            ...fromValues(stored, values),
            description: orNull(values.description),
            page_items: items.length ? items : null,
            page_order: Number(values.page_order) || 0,
            sort_order: row?.sort_order ?? Math.max(0, ...(data?.skills ?? []).map((skill) => skill.sort_order)) + 1,
          },
          p_primary: core(values) ? (values.primary as string[]).map(Number) : [],
          p_secondary: core(values) ? (values.secondary as string[]).map(Number) : [],
        })
      }}
      remove={(skill) => deleteRow('skills', 'id', skill.id)}
      deleteInfo={(skill) => <p>Its {linked(skill).length} tool links are removed. The tools themselves stay.</p>}
    />
  )
}
