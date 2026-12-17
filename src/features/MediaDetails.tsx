import { useRef, useState } from 'react'
import { deleteRow, describeError, insertRow } from '../lib/api'
import { formatBytes, formatDate, plural } from '../lib/format'
import { isImage, isPdf, isVideo, removeFiles, storagePath, uploadFile, type StoredFile } from '../lib/media'
import type { Project, ProjectImage } from '../lib/types'
import { Button, IconButton } from '../ui/Button'
import { Notice } from '../ui/Feedback'
import { Select } from '../ui/Fields'
import { ConfirmDialog, Modal } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

export function MediaPreview({ url }: { url: string }) {
  if (isVideo(url)) return <video src={url} controls />
  if (isImage(url)) return <img src={url} alt="" />
  return (
    <p>
      <a href={url} target="_blank" rel="noreferrer">
        Open {isPdf(url) ? 'the PDF' : 'the file'}
      </a>
    </p>
  )
}

interface DetailsProps {
  file: StoredFile
  usedBy: string[]
  projects: Project[]
  images: ProjectImage[]
  onClose: () => void
  onChanged: (close?: boolean) => void
}

export function MediaDetails({ file, usedBy, projects, images, onClose, onChanged }: DetailsProps) {
  const notify = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [project, setProject] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [version, setVersion] = useState(0)
  const links = images.filter((image) => storagePath(image.image_url) === file.path)
  const titles = new Map(projects.map((item) => [item.id, item.title]))
  const url = version ? `${file.url}?v=${version}` : file.url

  const run = async (task: () => Promise<void>, success: string, close = false) => {
    setBusy(true)
    try {
      await task()
      notify.success(success)
      onChanged(close)
    } catch (error) {
      notify.error(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  const replace = async (next: File | undefined) => {
    if (!next) return
    if (next.type !== file.type) return notify.error(`Choose a file of the same type (${file.type || 'unknown'}) so existing links keep working.`)
    setProgress(0)
    await run(async () => {
      await uploadFile(file.path, next, setProgress, true)
      setVersion(Date.now())
    }, 'File replaced. Browsers may show the old copy for up to an hour.')
    setProgress(null)
  }

  return (
    <>
      <Modal title={file.name} variant="drawer" onClose={onClose}>
        <div className="media-preview">
          <MediaPreview url={url} />
        </div>
        <dl className="facts">
          <div>
            <dt>Folder</dt>
            <dd>{file.folder}</dd>
          </div>
          <div>
            <dt>Size</dt>
            <dd>{formatBytes(file.size)}</dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>{formatDate(file.updated)}</dd>
          </div>
        </dl>
        <div className="inbox-actions">
          <Button
            variant="outline"
            size="sm"
            icon="copy"
            onClick={() =>
              void navigator.clipboard.writeText(file.url).then(
                () => notify.success('Address copied.'),
                () => notify.error('The address could not be copied.'),
              )
            }
          >
            Copy address
          </Button>
          <input ref={input} type="file" accept={file.type} className="sr-only" aria-label="Replacement file" onChange={(event) => void replace(event.target.files?.[0]).then(() => (event.target.value = ''))} />
          <Button variant="outline" size="sm" icon="refresh" busy={progress !== null} onClick={() => input.current?.click()}>
            {progress !== null ? `Replacing ${progress}%` : 'Replace file'}
          </Button>
          <Button variant="danger" size="sm" icon="trash" disabled={usedBy.length > 0} onClick={() => setConfirming(true)}>
            Delete
          </Button>
        </div>
        <h3 className="drawer-title">Used by</h3>
        {usedBy.length === 0 && <p className="muted">Nothing uses this file, so it can be deleted safely.</p>}
        {usedBy.length > 0 && (
          <>
            <ul className="usage">
              {usedBy.map((entry, index) => (
                <li key={`${entry}-${index}`}>{entry}</li>
              ))}
            </ul>
            <p className="field-hint">Remove it from {plural(usedBy.length, 'place')} before deleting.</p>
          </>
        )}
        {isImage(file.path) && (
          <>
            <h3 className="drawer-title">Project galleries</h3>
            <ul className="usage">
              {links.map((link) => (
                <li key={link.image_id}>
                  {titles.get(link.project_id)}
                  <IconButton
                    icon="close"
                    label={`Remove from ${titles.get(link.project_id)}`}
                    disabled={busy}
                    onClick={() => void run(() => deleteRow('project_images', 'image_id', link.image_id), 'Removed from the gallery.')}
                  />
                </li>
              ))}
            </ul>
            <Select label="Add to a project gallery" value={project} onChange={(event) => setProject(event.target.value)}>
              <option value="">Choose a project…</option>
              {projects
                .filter((item) => !links.some((link) => link.project_id === item.id))
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
            </Select>
            <Button
              size="sm"
              icon="plus"
              className="drawer-add"
              disabled={!project}
              busy={busy}
              onClick={() =>
                void run(async () => {
                  const order = Math.max(-1, ...images.filter((image) => image.project_id === Number(project)).map((image) => image.sort_order)) + 1
                  await insertRow('project_images', { project_id: Number(project), image_url: file.url, sort_order: order })
                  setProject('')
                }, 'Added to the gallery.')
              }
            >
              Add to gallery
            </Button>
          </>
        )}
        {usedBy.length > 0 && <Notice>Replacing keeps the same address, so everywhere using this file updates.</Notice>}
      </Modal>
      {confirming && (
        <ConfirmDialog title="Delete file?" confirmLabel="Delete permanently" busy={busy} onClose={() => setConfirming(false)} onConfirm={() => void run(() => removeFiles([file.path]), 'File deleted.', true)}>
          <p>
            <strong>{file.path}</strong> will be removed from storage. This cannot be undone.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
