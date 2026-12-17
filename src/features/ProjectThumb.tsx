import { useState } from 'react'
import { initials } from '../lib/format'
import { projectCover } from '../lib/media'
import type { Project } from '../lib/types'

export function ProjectThumb({ project }: { project: Project }) {
  const source = projectCover(project)
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <span className="thumb">{source && failed !== source ? <img src={source} alt="" loading="lazy" onError={() => setFailed(source)} /> : <b>{initials(project.title)}</b>}</span>
  )
}
