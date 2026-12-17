import { useState } from 'react'
import { ProjectThumb } from '../features/ProjectThumb'
import { deleteRow, describeError, list } from '../lib/api'
import { formatDate } from '../lib/format'
import type { CaseStudy, Project } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { ButtonLink, IconButton } from '../ui/Button'
import { Badge, EmptyState, ErrorState, PageHeader, Skeleton } from '../ui/Feedback'
import { SearchBox } from '../ui/Fields'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

async function load() {
  const [projects, studies] = await Promise.all([list<Project>('projects', ['sort_order', 'id']), list<CaseStudy>('project_case_studies', ['project_id'])])
  return { projects, studies }
}

export function CaseStudiesPage() {
  const { data, error, loading, reload } = useLoad(load)
  const [query, setQuery] = useState('')
  const [only, setOnly] = useState('')
  const [deleting, setDeleting] = useState<{ study: CaseStudy; title: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const notify = useToast()
  const study = (project: Project) => data?.studies.find((item) => item.project_id === project.id)
  const found = (data?.projects ?? []).filter((project) => project.title.toLowerCase().includes(query.toLowerCase()) && (!only || Boolean(study(project)) === (only === 'with')))

  const remove = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteRow('project_case_studies', 'id', deleting.study.id)
      notify.success('Case study deleted.')
      setDeleting(null)
      reload()
    } catch (failure) {
      notify.error(describeError(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader eyebrow="The story behind the work" title="Case" accent="studies." description="One case study per project: challenge, research, personas, wireframes, solution and outcomes." />
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Search projects" />
        <select aria-label="Case study" value={only} onChange={(event) => setOnly(event.target.value)}>
          <option value="">All projects</option>
          <option value="with">With a case study</option>
          <option value="without">Without a case study</option>
        </select>
      </div>
      {loading && <Skeleton />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && found.length === 0 && <EmptyState title="No projects match">Try a different search or filter.</EmptyState>}
      {found.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th data-grow>Project</th>
                <th>Status</th>
                <th>Case study</th>
                <th>Updated</th>
                <th className="cell-actions">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {found.map((project) => {
                const item = study(project)
                return (
                  <tr key={project.id}>
                    <td data-label="Project" data-grow>
                      <span className="media-cell">
                        <ProjectThumb project={project} />
                        {project.title}
                      </span>
                    </td>
                    <td data-label="Project status">
                      <Badge tone={project.status}>{project.status}</Badge>
                    </td>
                    <td data-label="Case study">{item ? 'Yes' : '—'}</td>
                    <td data-label="Updated">{formatDate(item?.updated_at)}</td>
                    <td className="cell-actions">
                      <ButtonLink to={`/case-studies/${project.id}`} variant="outline" size="sm" icon={item ? 'edit' : 'plus'}>
                        {item ? 'Edit' : 'Create'}
                      </ButtonLink>
                      {item && <IconButton icon="trash" tone="danger" label={`Delete the case study for ${project.title}`} onClick={() => setDeleting({ study: item, title: project.title })} />}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {deleting && (
        <ConfirmDialog title="Delete case study?" confirmLabel="Delete permanently" busy={busy} onConfirm={() => void remove()} onClose={() => setDeleting(null)}>
          <p>
            The case study for <strong>{deleting.title}</strong> will be removed and its page will stop appearing on the website. The project stays.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
