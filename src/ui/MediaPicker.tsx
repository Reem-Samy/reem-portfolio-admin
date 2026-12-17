import { useState } from 'react'
import { isImage, isPdf, isVideo, listStoredFiles } from '../lib/media'
import { useLoad } from '../lib/useLoad'
import { EmptyState, ErrorState, Skeleton } from './Feedback'
import { SearchBox } from './Fields'
import { Icon } from './Icon'
import { Modal } from './Modal'

export function MediaPicker({ onPick, onClose, accept }: { onPick: (url: string) => void; onClose: () => void; accept: string }) {
  const { data, error, loading, reload } = useLoad(() => listStoredFiles())
  const [query, setQuery] = useState('')
  const files = (data ?? []).filter((file) => {
    const allowed = isPdf(file.path) ? accept.includes('pdf') : isVideo(file.path) ? accept.includes('video') : isImage(file.path) && accept.includes('image')
    return allowed && file.path.toLowerCase().includes(query.toLowerCase())
  })

  return (
    <Modal title="Choose from the media library" onClose={onClose} wide>
      <SearchBox value={query} onChange={setQuery} placeholder="Search files" />
      {loading && <Skeleton rows={3} height={90} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && files.length === 0 && <EmptyState title="No matching files">Upload a file first, or change the search.</EmptyState>}
      <ul className="tile-grid">
        {files.map((file) => (
          <li key={file.path}>
            <button type="button" className="tile" onClick={() => onPick(file.url)}>
              <span className="tile-art">{isImage(file.path) ? <img src={file.url} alt="" loading="lazy" /> : <Icon name="cases" size={28} />}</span>
              <span className="tile-name">{file.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
