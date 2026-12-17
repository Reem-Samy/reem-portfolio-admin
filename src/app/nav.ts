import type { IconName } from '../ui/Icon'

export interface NavEntry {
  to: string
  label: string
  icon: IconName
}

export const NAV_GROUPS: { title: string; items: NavEntry[] }[] = [
  {
    title: 'Manage',
    items: [
      { to: '/', label: 'Overview', icon: 'overview' },
      { to: '/projects', label: 'Projects', icon: 'projects' },
      { to: '/categories', label: 'Categories', icon: 'categories' },
      { to: '/messages', label: 'Messages', icon: 'messages' },
      { to: '/media', label: 'Media library', icon: 'media' },
      { to: '/case-studies', label: 'Case studies', icon: 'cases' },
    ],
  },
  {
    title: 'Portfolio',
    items: [
      { to: '/tools', label: 'Tools', icon: 'tools' },
      { to: '/skills', label: 'Skills', icon: 'skills' },
      { to: '/services', label: 'Services', icon: 'services' },
      { to: '/workflow', label: 'Workflow', icon: 'workflow' },
      { to: '/profile', label: 'Profile & About', icon: 'profile' },
      { to: '/certifications', label: 'Certifications', icon: 'certifications' },
      { to: '/faq', label: 'FAQ', icon: 'faq' },
      { to: '/social', label: 'Social links', icon: 'social' },
      { to: '/content', label: 'Website content', icon: 'content' },
    ],
  },
  { title: 'Account', items: [{ to: '/settings', label: 'Settings', icon: 'settings' }] },
]

export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items)
