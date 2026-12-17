import { useState } from 'react'
import { deleteRow, describeError } from '../lib/api'
import { plural } from '../lib/format'
import { removeFiles, storagePath } from '../lib/media'
import { useLoad } from '../lib/useLoad'
import { supabase } from '../lib/supabase'
import { fetchUsage } from '../lib/usage'
import type { Project, ProjectImage } from '../lib/types'
import { ErrorState, Skeleton } from '../ui/Feedback'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

async function inspect(project: Project) {
  const [images, tools, study, usage] = await Promise.all([
    supabase.from('project_images').select('*').eq('project_id', project.id),
    supabase.from('project_tools').select('tool_id', { count: 'exact', head: true }).eq('project_id', project.id),
    supabase.from('project_case_studies').select('id', { count: 'exact', head: true }).eq('project_id', project.id),
    fetchUsage(),
  ])
  const failure = images.error ?? tools.error ?? study.error
  if (failure) throw failure
  const gallery = (images.data ?? []) as ProjectImage[]
  const own = new Map<string, number>()
  for (const url of [project.thumbnail_url, project.image, ...gallery.map((image) => image.image_url)]) {
    const path = storagePath(url)
    if (path) own.set(path, (own.get(path) ?? 0) + 1)
  }
  const exclusive = [...own].filter(([path, count]) => (usage.get(path)?.length ?? 0) <= count).map(([path]) => path)
  return { images: gallery.length, tools: tools.count ?? 0, study: study.count ?? 0, exclusive, shared: own.size - exclusive.length }
}

export function DeleteProject({ project, onClose, onDeleted }: { project: Project; onClose: () => void; onDeleted: () => void }) {
  const { data, error, reload } = useLoad(() => inspect(project), String(project.id))
  const [withFiles, setWithFiles] = useState(true)
  const [busy, setBusy] = useState(false)
  const notify = useToast()

  const confirm = async () => {
    if (!data) return
    setBusy(true)
    try {
      await deleteRow('projects', 'id', project.id)
    } catch (failure) {
      notify.error(describeError(failure))
      setBusy(false)
      return
    }
    try {
      if (withFiles) await removeFiles(data.exclusive)
      notify.success(`${project.title} was deleted.`)
    } catch (failure) {
      notify.error(`The project was deleted, but its files were not: ${describeError(failure)}`)
    }
    onDeleted()
  }

  return (
    <ConfirmDialog title="Delete project?" confirmLabel="Delete permanently" busy={busy} disabled={!data} onConfirm={() => void confirm()} onClose={onClose}>
      <p>
        <strong>{project.title}</strong> will be removed from the portfolio. This cannot be undone. To hide it instead, set its status to Draft or Archived.
      </p>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Skeleton rows={3} height={22} />}
      {data && (
        <>
          <ul className="impact">
            <li>
              <b>{data.images}</b> {data.images === 1 ? 'gallery image record' : 'gallery image records'} deleted with it
            </li>
            <li>
              <b>{data.tools}</b> {data.tools === 1 ? 'tool link' : 'tool links'} removed (the tools stay)
            </li>
            <li>
              <b>{data.study}</b> {data.study === 1 ? 'case study' : 'case studies'} deleted
            </li>
          </ul>
          {data.exclusive.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={withFiles} onChange={(event) => setWithFiles(event.target.checked)} />
              Also delete {plural(data.exclusive.length, 'uploaded file')} used only by this project
            </label>
          )}
          {data.shared > 0 && <p className="field-hint">{plural(data.shared, 'file')} shared with other content will be kept.</p>}
        </>
      )}
    </ConfirmDialog>
  )
}
