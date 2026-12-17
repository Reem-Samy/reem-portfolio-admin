import { Link } from 'react-router'
import { useAuth } from '../auth/context'
import { ProjectThumb } from '../features/ProjectThumb'
import { list } from '../lib/api'
import { fetchCatalog } from '../lib/catalog'
import { formatDate, timeAgo } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Activity, ContactMessage } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { ButtonLink } from '../ui/Button'
import { BarList, StatusSplit } from '../ui/Charts'
import { Badge, EmptyState, ErrorState, PageHeader, Skeleton } from '../ui/Feedback'
import { Icon } from '../ui/Icon'

const ENTITY: Record<string, string> = {
  projects: 'project',
  categories: 'category',
  tools: 'tool',
  project_case_studies: 'case study',
  skills: 'skill',
  services: 'service',
  process_steps: 'workflow step',
  timeline_entries: 'timeline entry',
  certifications: 'certification',
  site_profile: 'profile',
  social_links: 'social link',
  site_content: 'page content',
  faq_categories: 'FAQ topic',
  faqs: 'question',
  contact_messages: 'message',
}

async function fetchOverview() {
  const [catalog, messages, activity] = await Promise.all([
    fetchCatalog(),
    list<ContactMessage>('contact_messages', ['created_at:desc']),
    supabase.from('admin_activity').select('*').order('created_at', { ascending: false }).limit(8),
  ])
  if (activity.error) throw activity.error
  return { ...catalog, messages, activity: (activity.data ?? []) as Activity[] }
}

export function OverviewPage() {
  const { admin } = useAuth()
  const { data, error, loading, reload } = useLoad(fetchOverview)
  const first = admin?.full_name.split(' ')[0] ?? ''

  const header = (
    <PageHeader
      eyebrow="Dashboard overview"
      title="Welcome back,"
      accent={`${first}.`}
      description="The current state of your portfolio, straight from the database."
    />
  )
  if (loading) return <>{header}<Skeleton rows={4} height={120} /></>
  if (error || !data) return <>{header}<ErrorState message={error ?? ''} onRetry={reload} /></>

  const count = (status: string) => data.projects.filter((project) => project.status === status).length
  const unread = data.messages.filter((message) => message.status === 'Unread').length
  const stats = [
    { label: 'Total projects', value: data.projects.length, to: '/projects' },
    { label: 'Published', value: count('Published'), to: '/projects?status=Published' },
    { label: 'Drafts', value: count('Draft'), to: '/projects?status=Draft' },
    { label: 'Archived', value: count('Archived'), to: '/projects?status=Archived' },
    { label: 'Categories', value: data.categories.length, to: '/categories' },
    { label: 'Tools', value: data.tools.length, to: '/tools' },
    { label: 'Messages', value: data.messages.length, to: '/messages' },
    { label: 'Unread', value: unread, to: '/messages?filter=Unread', highlight: unread > 0 },
  ]
  const byCategory = [
    ...data.categories.map((category) => ({ label: category.name, value: data.projects.filter((project) => project.category_id === category.category_id).length })),
    { label: 'Uncategorised', value: data.projects.filter((project) => !project.category_id).length },
  ]
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)
  const recent = [...data.projects].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 5)
  const admins = new Map(data.admins.map((item) => [item.id, item.full_name]))

  return (
    <>
      {header}
      <ul className="stats">
        {stats.map((stat, index) => (
          <li key={stat.label} style={{ animationDelay: `${index * 40}ms` }} data-highlight={stat.highlight || undefined}>
            <Link to={stat.to}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
              <Icon name="chevronRight" size={14} />
            </Link>
          </li>
        ))}
      </ul>
      <div className="quick">
        <ButtonLink to="/projects/new" icon="plus">
          Add project
        </ButtonLink>
        <ButtonLink to="/categories?new=1" variant="outline" icon="categories">
          Add category
        </ButtonLink>
        <ButtonLink to="/messages" variant="outline" icon="messages">
          Manage messages
        </ButtonLink>
      </div>
      <div className="board">
        <section className="panel">
          <h2>Projects by category</h2>
          {byCategory.length ? <BarList data={byCategory} unit="projects" /> : <EmptyState title="No projects yet" />}
        </section>
        <section className="panel">
          <h2>Publication status</h2>
          <StatusSplit
            unit="projects"
            data={[
              { label: 'Published', value: count('Published'), color: 'var(--chart-published)' },
              { label: 'Draft', value: count('Draft'), color: 'var(--chart-draft)' },
              { label: 'Archived', value: count('Archived'), color: 'var(--chart-archived)' },
            ]}
          />
        </section>
        <section className="panel">
          <h2>Recent projects</h2>
          <ul className="feed">
            {recent.map((project) => (
              <li key={project.id}>
                <Link to={`/projects/${project.id}`} className="media-cell">
                  <ProjectThumb project={project} />
                  <span>
                    {project.title}
                    <small>Updated {formatDate(project.updated_at)}</small>
                  </span>
                </Link>
                <Badge tone={project.status}>{project.status}</Badge>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2>Recent messages</h2>
          {data.messages.length === 0 && <EmptyState title="No messages yet">Messages from the contact form appear here.</EmptyState>}
          <ul className="feed">
            {data.messages.slice(0, 5).map((message) => (
              <li key={message.message_id}>
                <Link to={`/messages?id=${message.message_id}`}>
                  {message.sender_name}
                  <small>
                    {message.project_type} · {timeAgo(message.created_at)}
                  </small>
                </Link>
                <Badge tone={message.status}>{message.status}</Badge>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel board-wide">
          <h2>Recent administrative activity</h2>
          {data.activity.length === 0 && <EmptyState title="No activity recorded yet">Changes made from now on are logged by the database.</EmptyState>}
          <ul className="timeline">
            {data.activity.map((entry) => (
              <li key={entry.id} data-action={entry.action}>
                <p>
                  <strong>{(entry.admin_id && admins.get(entry.admin_id)) || 'An administrator'}</strong> {entry.action} {ENTITY[entry.entity] ?? entry.entity}
                  {entry.label && <em> {entry.label}</em>}
                </p>
                <small>{timeAgo(entry.created_at)}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
