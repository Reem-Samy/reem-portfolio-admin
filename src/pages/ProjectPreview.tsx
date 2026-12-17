import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { env } from '../config/env'
import { DeleteProject } from '../features/DeleteProject'
import { fetchCatalog } from '../lib/catalog'
import { formatDate } from '../lib/format'
import { bundledGallery, projectCover, resolveUrl } from '../lib/media'
import { useLoad } from '../lib/useLoad'
import { Button, ButtonLink, ExternalButton } from '../ui/Button'
import { Badge, EmptyState, ErrorState, Notice, Skeleton } from '../ui/Feedback'

export function ProjectPreviewPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, error, loading, reload } = useLoad(fetchCatalog, id)
  const [deleting, setDeleting] = useState(false)
  if (loading) return <Skeleton rows={5} height={110} />
  if (error || !data) return <ErrorState message={error ?? ''} onRetry={reload} />
  const project = data.projects.find((item) => String(item.id) === id)
  if (!project) {
    return (
      <EmptyState title="Project not found" action={<ButtonLink to="/projects">Back to projects</ButtonLink>}>
        It may have been deleted.
      </EmptyState>
    )
  }
  const category = data.categories.find((item) => item.category_id === project.category_id)?.name
  const tools = data.tools.filter((tool) => data.projectTools.some((link) => link.project_id === project.id && link.tool_id === tool.tool_id))
  const gallery = [
    ...data.images.filter((image) => image.project_id === project.id).map((image) => ({ src: resolveUrl(image.image_url), alt: image.alt_text ?? '' })),
    ...bundledGallery(project.slug).map((asset) => ({ src: asset.path, alt: asset.name })),
  ]
  const hero = resolveUrl(project.image) ?? projectCover(project)
  const facts = [
    ['Category', category],
    ['Type', project.project_type],
    ['Role', project.project_role],
    ['Duration', project.duration],
    ['Date', project.project_date ? formatDate(project.project_date) : null],
    ['Managed by', data.admins.find((admin) => admin.id === project.managed_by)?.full_name],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]))
  const sections = [
    ['Overview', project.description],
    ['Objectives', project.objectives],
    ['Audience', project.target_audience],
    ['Contributions', project.contributions],
    ['Deliverables', project.deliverables],
    ['Outcome', project.outcomes],
  ].filter((section): section is [string, string] => Boolean(section[1]))

  return (
    <article className="preview">
      <div className="preview-bar">
        <ButtonLink to="/projects" variant="ghost" size="sm" icon="chevronLeft">
          Projects
        </ButtonLink>
        <span>
          {project.status === 'Published' && <ExternalButton href={`${env.portfolioUrl}/projects/${project.slug}`} size="sm">Open live page</ExternalButton>}
          <ButtonLink to={`/projects/${project.id}/edit`} size="sm" icon="edit">
            Edit
          </ButtonLink>
          <Button variant="danger" size="sm" icon="trash" onClick={() => setDeleting(true)}>
            Delete
          </Button>
        </span>
      </div>
      {project.status !== 'Published' && <Notice tone="warning">This project is {project.status.toLowerCase()}. Only administrators can see this preview.</Notice>}
      <header className="preview-head">
        <p className="eyebrow">{category ?? 'Uncategorised'}</p>
        <h1>{project.title}</h1>
        <Badge tone={project.status}>{project.status}</Badge>
        {project.short_description && <p className="page-lede">{project.short_description}</p>}
      </header>
      {hero && <img className="preview-hero" src={hero} alt={`${project.title} preview`} />}
      <dl className="facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {tools.length > 0 && (
        <p className="tags">
          {tools.map((tool) => (
            <span key={tool.tool_id}>{tool.name}</span>
          ))}
        </p>
      )}
      {sections.map(([title, body]) => (
        <section key={title} className="preview-section">
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      {gallery.length > 0 && (
        <section className="preview-section">
          <h2>Gallery</h2>
          <ul className="preview-gallery">
            {gallery.map((image) => (
              <li key={image.src}>
                <img src={image.src ?? ''} alt={image.alt} loading="lazy" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="preview-links">
        {[
          ['Live site', project.live_url],
          ['Behance', project.behance_url],
          ['GitHub', project.github_url],
        ].map(([label, url]) => url && <ExternalButton key={label} href={url}>{label!}</ExternalButton>)}
      </p>
      <p className="field-hint">This preview shows the stored content. The website adds its own animated layout around it.</p>
      {deleting && <DeleteProject project={project} onClose={() => setDeleting(false)} onDeleted={() => void navigate('/projects')} />}
    </article>
  )
}
