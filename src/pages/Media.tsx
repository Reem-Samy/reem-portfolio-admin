import { useRef, useState } from 'react'
import { MediaDetails, MediaPreview } from '../features/MediaDetails'
import { describeError, list } from '../lib/api'
import { formatBytes, plural } from '../lib/format'
import { isImage, isPdf, isVideo, listStoredFiles, MEDIA_TYPES, siteAssets, uploadFile, uploadPath, validateFile, type SiteAsset } from '../lib/media'
import type { Project, ProjectImage } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { fetchUsage } from '../lib/usage'
import { Button } from '../ui/Button'
import { EmptyState, ErrorState, Notice, PageHeader, Pagination, Skeleton } from '../ui/Feedback'
import { SearchBox } from '../ui/Fields'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

async function load() {
  const [files, usage, projects, images] = await Promise.all([listStoredFiles(), fetchUsage(), list<Project>('projects', ['sort_order', 'id']), list<ProjectImage>('project_images', ['sort_order', 'image_id'])])
  return { files, usage, projects, images }
}

const PAGE = 24

const kind = (path: string) => (isImage(path) ? 'image' : isVideo(path) ? 'video' : isPdf(path) ? 'document' : 'other')

export function MediaPage() {
  const { data, error, loading, reload } = useLoad(load)
  const [source, setSource] = useState<'uploads' | 'site'>('uploads')
  const [query, setQuery] = useState('')
  const [folder, setFolder] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const [asset, setAsset] = useState<SiteAsset | null>(null)
  const [progress, setProgress] = useState<{ name: string; percent: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const notify = useToast()

  const uploads = source === 'uploads'
  const all = uploads ? (data?.files ?? []).map((file) => ({ key: file.path, folder: file.folder, url: file.url, name: file.name, size: file.size })) : siteAssets.map((item) => ({ key: item.path, folder: item.group, url: item.path, name: item.name, size: item.size }))
  const folders = [...new Set(all.map((item) => item.folder))].sort()
  const found = all.filter((item) => item.key.toLowerCase().includes(query.toLowerCase()) && (!folder || item.folder === folder) && (!type || kind(item.key) === type))
  const pages = Math.max(1, Math.ceil(found.length / PAGE))
  const current = Math.min(page, pages)
  const selected = data?.files.find((file) => file.path === open)
  const reset = () => setPage(1)

  const upload = async (files: File[]) => {
    let done = 0
    for (const file of files) {
      const problem = validateFile(file, MEDIA_TYPES)
      if (problem) {
        notify.error(problem)
        continue
      }
      try {
        await uploadFile(uploadPath(folder && uploads ? folder.replace('(root)', 'library') : 'library', file), file, (percent) => setProgress({ name: file.name, percent }))
        done += 1
      } catch (failure) {
        notify.error(`${file.name}: ${describeError(failure)}`)
      }
    }
    setProgress(null)
    if (done) {
      notify.success(`${plural(done, 'file')} uploaded.`)
      reload()
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Images & files"
        title="Media"
        accent="library."
        description="Upload, organise and reuse portfolio artwork."
        actions={
          <>
            <input
              ref={input}
              type="file"
              multiple
              accept={MEDIA_TYPES}
              className="sr-only"
              aria-label="Upload files"
              onChange={(event) => {
                const files = [...(event.target.files ?? [])]
                event.target.value = ''
                void upload(files)
              }}
            />
            <Button icon="upload" busy={Boolean(progress)} onClick={() => input.current?.click()}>
              Upload files
            </Button>
          </>
        }
      />
      {progress && (
        <p className="upload-row">
          {progress.name}
          <progress max={100} value={progress.percent} aria-label="Upload progress" />
          {progress.percent}%
        </p>
      )}
      <div className="toolbar">
        <span className="segmented" role="group" aria-label="Source">
          {(['uploads', 'site'] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={source === item}
              onClick={() => {
                setSource(item)
                setFolder('')
                reset()
              }}
            >
              {item === 'uploads' ? `Uploaded ${data?.files.length ?? ''}` : `Built into website ${siteAssets.length}`}
            </button>
          ))}
        </span>
        <SearchBox
          value={query}
          onChange={(value) => {
            setQuery(value)
            reset()
          }}
          placeholder="Search by file name"
        />
        <select
          aria-label="Folder"
          value={folder}
          onChange={(event) => {
            setFolder(event.target.value)
            reset()
          }}
        >
          <option value="">All folders</option>
          {folders.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          aria-label="File type"
          value={type}
          onChange={(event) => {
            setType(event.target.value)
            reset()
          }}
        >
          <option value="">All types</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
          <option value="document">Documents</option>
          <option value="other">Other</option>
        </select>
      </div>
      {!uploads && <Notice>These files ship with the website’s code. They are shown for reference and change with a website update.</Notice>}
      {uploads && loading && <Skeleton rows={3} height={110} />}
      {uploads && error && <ErrorState message={error} onRetry={reload} />}
      {(!uploads || data) && found.length === 0 && <EmptyState title="No files found">{uploads ? 'Upload a file, or change the search and filters.' : 'Change the search and filters.'}</EmptyState>}
      <ul className="tile-grid">
        {found.slice((current - 1) * PAGE, current * PAGE).map((item) => {
          const usedBy = uploads ? (data?.usage.get(item.key)?.length ?? 0) : null
          return (
            <li key={item.key}>
              <button type="button" className="tile" onClick={() => (uploads ? setOpen(item.key) : setAsset(siteAssets.find((entry) => entry.path === item.key) ?? null))}>
                <span className="tile-art">{isImage(item.key) ? <img src={item.url} alt="" loading="lazy" /> : <Icon name="cases" size={30} />}</span>
                <span className="tile-name">{item.name}</span>
                <small>
                  {formatBytes(item.size)}
                  {usedBy !== null && ` · ${usedBy ? `used ${usedBy}×` : 'unused'}`}
                </small>
              </button>
            </li>
          )
        })}
      </ul>
      {found.length > PAGE && <Pagination page={current} pages={pages} total={found.length} onChange={setPage} />}
      {selected && data && (
        <MediaDetails
          key={selected.path}
          file={selected}
          usedBy={data.usage.get(selected.path) ?? []}
          projects={data.projects}
          images={data.images}
          onClose={() => setOpen(null)}
          onChanged={(close) => {
            if (close) setOpen(null)
            reload()
          }}
        />
      )}
      {asset && (
        <Modal title={asset.name} onClose={() => setAsset(null)} wide>
          <div className="media-preview">
            <MediaPreview url={asset.path} />
          </div>
          <p className="muted">
            {asset.group} · {formatBytes(asset.size)}
          </p>
        </Modal>
      )}
    </>
  )
}
