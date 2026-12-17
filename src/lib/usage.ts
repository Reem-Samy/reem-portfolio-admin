import { list } from './api'
import { storagePath } from './media'
import type { Row } from './types'

const SOURCES: { table: string; columns: string[]; label: string; name: string }[] = [
  { table: 'projects', columns: ['thumbnail_url', 'image'], label: 'Project', name: 'title' },
  { table: 'project_images', columns: ['image_url'], label: 'Project gallery', name: 'alt_text' },
  { table: 'categories', columns: ['image_url'], label: 'Category', name: 'name' },
  { table: 'tools', columns: ['icon_url'], label: 'Tool', name: 'name' },
  { table: 'skills', columns: ['icon_url'], label: 'Skill', name: 'name' },
  { table: 'services', columns: ['icon_url'], label: 'Service', name: 'title' },
  { table: 'process_steps', columns: ['icon_url', 'image_url'], label: 'Workflow step', name: 'title' },
  { table: 'timeline_entries', columns: ['icon_url'], label: 'Timeline', name: 'title' },
  { table: 'certifications', columns: ['image_url', 'certificate_url'], label: 'Certification', name: 'title' },
  { table: 'site_profile', columns: ['profile_image_url', 'logo_url', 'cv_url'], label: 'Profile', name: 'full_name' },
  { table: 'site_content', columns: ['media_url'], label: 'Website content', name: 'title' },
]

export type UsageMap = Map<string, string[]>

export async function fetchUsage(): Promise<UsageMap> {
  const results = await Promise.all(SOURCES.map((source) => list<Row>(source.table)))
  const usage: UsageMap = new Map()
  SOURCES.forEach((source, index) => {
    for (const row of results[index]) {
      for (const column of source.columns) {
        const path = storagePath(row[column] as string | null)
        if (!path) continue
        const name = typeof row[source.name] === 'string' ? (row[source.name] as string) : ''
        usage.set(path, [...(usage.get(path) ?? []), `${source.label}${name ? `: ${name}` : ''}`])
      }
    }
  })
  return usage
}
