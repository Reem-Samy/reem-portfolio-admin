import { useState } from 'react'
import { Collection } from '../features/Collection'
import { fromValues, toValues, type FieldDef } from '../features/fields'
import { describeError, insertRow, list, rpc, updateRow } from '../lib/api'
import { BRAND_OPTIONS } from '../lib/brands'
import { plural, text } from '../lib/format'
import type { Project, ProjectTool, Row, Tool } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Notice } from '../ui/Feedback'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

async function load() {
  const [tools, projects, links, skillLinks] = await Promise.all([
    list<Tool>('tools', ['sort_order', 'tool_id']),
    list<Project>('projects', ['sort_order', 'id']),
    list<ProjectTool>('project_tools', ['project_id', 'tool_id']),
    list<{ skill_id: number; tool_id: number }>('skill_tools', ['skill_id', 'tool_id']),
  ])
  return { tools, projects, links, skillLinks }
}

function DeleteTool({ tool, projects, skills, onClose, onDone }: { tool: Tool; projects: number; skills: number; onClose: () => void; onDone: () => void }) {
  const notify = useToast()
  const [unlink, setUnlink] = useState(false)
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    try {
      await rpc('delete_tool', { p_id: tool.tool_id, p_unlink: unlink })
      notify.success(`${tool.name} was deleted.`)
      onDone()
    } catch (error) {
      notify.error(describeError(error))
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog title="Delete tool?" confirmLabel="Delete tool" busy={busy} disabled={projects > 0 && !unlink} onConfirm={() => void confirm()} onClose={onClose}>
      <p>
        <strong>{tool.name}</strong> will be permanently removed.
      </p>
      {skills > 0 && <p>It will also disappear from {plural(skills, 'skill')}.</p>}
      {projects > 0 && (
        <>
          <Notice tone="warning">{plural(projects, 'project')} list this tool. The projects themselves are not deleted.</Notice>
          <label className="check">
            <input type="checkbox" checked={unlink} onChange={(event) => setUnlink(event.target.checked)} />
            Remove it from those projects and delete it
          </label>
        </>
      )}
    </ConfirmDialog>
  )
}

export function ToolsPage() {
  const { data, error, loading, reload } = useLoad(load)
  const used = (tool: Tool) => data?.links.filter((link) => link.tool_id === tool.tool_id) ?? []
  const titles = new Map(data?.projects.map((project) => [project.id, project.title]))
  const types = [...new Set(data?.tools.map((tool) => tool.tool_type))].sort()

  const fields: FieldDef[] = [
    { name: 'name', label: 'Name', type: 'text', required: true, max: 60 },
    { name: 'tool_type', label: 'Type', type: 'text', required: true, max: 60, hint: types.length ? `In use: ${types.join(', ')}` : undefined },
    { name: 'description', label: 'Description', type: 'textarea', max: 200 },
    { name: 'icon_code', label: 'Built-in logo', type: 'select', options: BRAND_OPTIONS, hint: 'Logos drawn by the website.' },
    { name: 'icon_url', label: 'Custom icon', type: 'file', folder: 'tools', hint: 'Used when there is no built-in logo.' },
    { name: 'project_ids', label: 'Used in projects', type: 'chips', options: data?.projects.map((project) => ({ value: String(project.id), label: project.title })) },
  ]
  const stored = fields.slice(0, -1)

  return (
    <Collection<Tool>
      noun="tool"
      header={{ eyebrow: 'Software & technologies', title: 'Design', accent: 'tools.', description: 'Tools shown on project pages, Skills & Tools and the resume.' }}
      rows={data?.tools}
      loading={loading}
      error={error}
      reload={reload}
      reorder="tools"
      rowId={(tool) => tool.tool_id}
      rowTitle={(tool) => tool.name}
      search={(tool) => `${tool.name} ${tool.tool_type} ${tool.description ?? ''}`}
      filter={{ label: 'Type', options: types.map((type) => ({ value: type, label: type })), match: (tool, value) => tool.tool_type === value }}
      columns={[
        {
          label: 'Tool',
          grow: true,
          sort: (tool) => tool.name,
          render: (tool) => (
            <span>
              <strong>{tool.name}</strong>
              <small>{tool.description}</small>
            </span>
          ),
        },
        { label: 'Type', sort: (tool) => tool.tool_type, render: (tool) => tool.tool_type },
        { label: 'Projects', sort: (tool) => used(tool).length, render: (tool) => <span title={used(tool).map((link) => titles.get(link.project_id)).join(', ')}>{used(tool).length}</span> },
      ]}
      fields={fields}
      values={(row) => ({ ...toValues(stored, row), project_ids: row ? used(row).map((link) => String(link.project_id)) : [] })}
      validate={(values, row): Record<string, string> =>
        data?.tools.some((tool) => tool.tool_id !== row?.tool_id && tool.name.toLowerCase() === text(values.name).trim().toLowerCase()) ? { name: 'This tool already exists.' } : {}
      }
      save={async (values, row) => {
        const record = fromValues(stored, values)
        const saved = row
          ? await updateRow<Row>('tools', 'tool_id', row.tool_id, record)
          : await insertRow<Row>('tools', { ...record, sort_order: Math.max(0, ...(data?.tools ?? []).map((tool) => tool.sort_order)) + 1 })
        await rpc('set_tool_projects', { p_tool_id: saved.tool_id, p_project_ids: (values.project_ids as string[]).map(Number) })
      }}
      deleteDialog={(tool, close) => (
        <DeleteTool
          tool={tool}
          projects={used(tool).length}
          skills={data?.skillLinks.filter((link) => link.tool_id === tool.tool_id).length ?? 0}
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
