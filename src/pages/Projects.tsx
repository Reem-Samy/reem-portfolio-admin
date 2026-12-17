import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { env } from '../config/env'
import { DeleteProject } from '../features/DeleteProject'
import { ProjectThumb } from '../features/ProjectThumb'
import { fetchCatalog, type Catalog } from '../lib/catalog'
import { formatDate } from '../lib/format'
import { readPreferences, savePreferences } from '../lib/preferences'
import type { Project } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { ButtonLink, IconButton } from '../ui/Button'
import { Badge, EmptyState, ErrorState, PageHeader, Pagination, Skeleton } from '../ui/Feedback'
import { SearchBox } from '../ui/Fields'
import { Icon } from '../ui/Icon'

const SORTS = {
  updated: { label: 'Recently updated', compare: (a: Project, b: Project) => b.updated_at.localeCompare(a.updated_at) },
  newest: { label: 'Newest first', compare: (a: Project, b: Project) => b.created_at.localeCompare(a.created_at) },
  oldest: { label: 'Oldest first', compare: (a: Project, b: Project) => a.created_at.localeCompare(b.created_at) },
  title: { label: 'Title A to Z', compare: (a: Project, b: Project) => a.title.localeCompare(b.title) },
  site: { label: 'Website order', compare: (a: Project, b: Project) => Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order || a.id - b.id },
}

function Actions({ project, onDelete }: { project: Project; onDelete: () => void }) {
  return (
    <span className="row-actions">
      <Link className="icon-button" to={`/projects/${project.id}`} aria-label={`View ${project.title}`} title="View">
        <Icon name="eye" size={16} />
      </Link>
      <Link className="icon-button" to={`/projects/${project.id}/edit`} aria-label={`Edit ${project.title}`} title="Edit">
        <Icon name="edit" size={16} />
      </Link>
      {project.status === 'Published' && (
        <a className="icon-button" href={`${env.portfolioUrl}/projects/${project.slug}`} target="_blank" rel="noreferrer" aria-label={`Open ${project.title} on the website`} title="Open on website">
          <Icon name="external" size={16} />
        </a>
      )}
      <IconButton icon="trash" tone="danger" label={`Delete ${project.title}`} onClick={onDelete} />
    </span>
  )
}

function lookup(catalog: Catalog) {
  const categories = new Map(catalog.categories.map((category) => [category.category_id, category.name]))
  const tools = new Map(catalog.tools.map((tool) => [tool.tool_id, tool.name]))
  const admins = new Map(catalog.admins.map((admin) => [admin.id, admin.full_name]))
  return {
    category: (project: Project) => (project.category_id ? (categories.get(project.category_id) ?? '—') : 'Uncategorised'),
    tools: (project: Project) => catalog.projectTools.filter((link) => link.project_id === project.id).map((link) => tools.get(link.tool_id) ?? ''),
    admin: (project: Project) => (project.managed_by ? (admins.get(project.managed_by) ?? '—') : 'Unassigned'),
  }
}

export function ProjectsPage() {
  const { data, error, loading, reload } = useLoad(fetchCatalog)
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState(() => readPreferences().projectView)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const size = readPreferences().pageSize
  const query = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const status = params.get('status') ?? ''
  const sort = (params.get('sort') ?? 'updated') as keyof typeof SORTS

  const change = (name: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(name, value)
        else next.delete(name)
        if (name !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )

  const names = data && lookup(data)
  const found = (data?.projects ?? [])
    .filter(
      (project) =>
        (!query || `${project.title} ${project.slug} ${project.project_type ?? ''} ${names!.tools(project).join(' ')}`.toLowerCase().includes(query.toLowerCase())) &&
        (!category || String(project.category_id) === category) &&
        (!status || project.status === status),
    )
    .sort((SORTS[sort] ?? SORTS.updated).compare)
  const pages = Math.max(1, Math.ceil(found.length / size))
  const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1))
  const shown = found.slice((page - 1) * size, page * size)

  const choose = (next: 'table' | 'grid') => {
    setView(next)
    savePreferences({ projectView: next })
  }

  return (
    <>
      <PageHeader
        eyebrow="Portfolio work"
        title="Projects"
        accent="library."
        description="Everything on the Work pages. Drafts and archived projects stay hidden from visitors."
        actions={
          <ButtonLink to="/projects/new" icon="plus">
            Add new project
          </ButtonLink>
        }
      />
      <div className="toolbar">
        <SearchBox value={query} onChange={(value) => change('q', value)} placeholder="Search by title, type or tool" />
        <select aria-label="Category" value={category} onChange={(event) => change('category', event.target.value)}>
          <option value="">All categories</option>
          {data?.categories.map((item) => (
            <option key={item.category_id} value={item.category_id}>
              {item.name}
            </option>
          ))}
        </select>
        <select aria-label="Status" value={status} onChange={(event) => change('status', event.target.value)}>
          <option value="">All statuses</option>
          <option>Published</option>
          <option>Draft</option>
          <option>Archived</option>
        </select>
        <select aria-label="Sort by" value={sort} onChange={(event) => change('sort', event.target.value)}>
          {Object.entries(SORTS).map(([value, item]) => (
            <option key={value} value={value}>
              {item.label}
            </option>
          ))}
        </select>
        <span className="segmented toolbar-end" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'table'} onClick={() => choose('table')}>
            <Icon name="rows" size={15} /> Table
          </button>
          <button type="button" aria-pressed={view === 'grid'} onClick={() => choose('grid')}>
            <Icon name="grid" size={15} /> Grid
          </button>
        </span>
      </div>

      {loading && <Skeleton rows={6} height={64} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && found.length === 0 && (
        <EmptyState title={data.projects.length ? 'No projects match' : 'No projects yet'} action={data.projects.length ? undefined : <ButtonLink to="/projects/new">Add the first project</ButtonLink>}>
          {data.projects.length ? 'Try a different search or filter.' : 'Projects you create appear here.'}
        </EmptyState>
      )}

      {names && shown.length > 0 && view === 'table' && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th data-grow>Project</th>
                <th>Category</th>
                <th>Status</th>
                <th>Tools</th>
                <th>Created</th>
                <th>Modified</th>
                <th>Managed by</th>
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((project) => (
                <tr key={project.id}>
                  <td data-label="Project" data-grow>
                    <span className="media-cell">
                      <ProjectThumb project={project} />
                      <span>
                        <Link to={`/projects/${project.id}`}>{project.title}</Link>
                        <small>
                          /{project.slug}
                          {project.is_featured && ' · Featured'}
                        </small>
                      </span>
                    </span>
                  </td>
                  <td data-label="Category">{names.category(project)}</td>
                  <td data-label="Status">
                    <Badge tone={project.status}>{project.status}</Badge>
                  </td>
                  <td data-label="Tools">
                    <span className="tags">
                      {names.tools(project).map((tool) => (
                        <span key={tool}>{tool}</span>
                      ))}
                      {names.tools(project).length === 0 && '—'}
                    </span>
                  </td>
                  <td data-label="Created">{formatDate(project.created_at)}</td>
                  <td data-label="Modified">{formatDate(project.updated_at)}</td>
                  <td data-label="Managed by">{names.admin(project)}</td>
                  <td className="cell-actions">
                    <Actions project={project} onDelete={() => setDeleting(project)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {names && shown.length > 0 && view === 'grid' && (
        <ul className="project-grid">
          {shown.map((project) => (
            <li key={project.id} className="project-card">
              <Link to={`/projects/${project.id}`} className="project-card-art" aria-label={`View ${project.title}`}>
                <ProjectThumb project={project} />
                <Badge tone={project.status}>{project.status}</Badge>
              </Link>
              <div className="project-card-body">
                <p className="eyebrow">{names.category(project)}</p>
                <h3>{project.title}</h3>
                <p className="muted">
                  {names.tools(project).join(', ') || 'No tools linked'} · Updated {formatDate(project.updated_at)}
                </p>
                <Actions project={project} onDelete={() => setDeleting(project)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {found.length > size && <Pagination page={page} pages={pages} total={found.length} onChange={(next) => change('page', String(next))} />}
      {deleting && (
        <DeleteProject
          project={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null)
            reload()
          }}
        />
      )}
    </>
  )
}
