import type { FieldDef } from '../features/fields'
import { SimpleCollection, type Ordered } from '../features/SimpleCollection'
import { list } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { Badge, ErrorState, Skeleton } from '../ui/Feedback'

interface SocialLink extends Ordered {
  platform: string
  url: string
  is_visible: boolean
}

const FIELDS: FieldDef[] = [
  { name: 'platform', label: 'Platform', type: 'text', required: true, max: 40, hint: 'For example: LinkedIn, Behance, GitHub, Dribbble' },
  { name: 'url', label: 'Address', type: 'url', required: true, max: 300, wide: true },
  { name: 'is_visible', label: 'Show on the website', type: 'switch' },
]

export function SocialPage() {
  const profile = useLoad(() => list<{ id: number }>('site_profile', ['id']))
  if (profile.loading) return <Skeleton />
  if (profile.error) return <ErrorState message={profile.error} onRetry={profile.reload} />

  return (
    <SimpleCollection<SocialLink>
      table="social_links"
      noun="link"
      header={{ eyebrow: 'Elsewhere', title: 'Social', accent: 'links.', description: 'Used in the menu, footer, contact card and resume. Turn a link off to hide it without losing it.' }}
      rowTitle={(link) => link.platform}
      search={(link) => `${link.platform} ${link.url}`}
      fields={FIELDS}
      defaults={{ is_visible: true }}
      extra={() => ({ profile_id: profile.data?.[0]?.id ?? null })}
      columns={[
        { label: 'Platform', sort: (link) => link.platform, render: (link) => <strong>{link.platform}</strong> },
        {
          label: 'Address',
          grow: true,
          render: (link) => (
            <a href={link.url} target="_blank" rel="noreferrer">
              {link.url}
            </a>
          ),
        },
        { label: 'Status', render: (link) => <Badge tone={link.is_visible ? 'Visible' : 'Hidden'}>{link.is_visible ? 'Enabled' : 'Disabled'}</Badge> },
      ]}
    />
  )
}
