import { useRef, useState } from 'react'
import { describeError } from '../lib/api'
import { IMAGE_TYPES, resolveUrl, uploadFile, uploadPath, validateFile } from '../lib/media'
import { Button, IconButton } from '../ui/Button'
import { MediaPicker } from '../ui/MediaPicker'
import { useToast } from '../ui/toast-context'

export interface GalleryItem {
  key: string
  image_id?: number
  image_url: string
  alt_text: string
}

export function GalleryEditor({ items, onChange, folder, onBusy }: { items: GalleryItem[]; onChange: (next: (current: GalleryItem[]) => GalleryItem[]) => void; folder: string; onBusy?: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [uploads, setUploads] = useState<Record<string, number>>({})
  const [picking, setPicking] = useState(false)
  const notify = useToast()
  const add = (url: string, alt: string) => onChange((current) => [...current, { key: `${url}-${Math.random()}`, image_url: url, alt_text: alt }])

  const upload = async (files: File[]) => {
    onBusy?.(true)
    for (const file of files) {
      const problem = validateFile(file, IMAGE_TYPES)
      if (problem) {
        notify.error(problem)
        continue
      }
      try {
        const url = await uploadFile(uploadPath(folder, file), file, (percent) => setUploads((current) => ({ ...current, [file.name]: percent })))
        add(url, file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '))
      } catch (failure) {
        notify.error(`${file.name}: ${describeError(failure)}`)
      }
      setUploads((current) => Object.fromEntries(Object.entries(current).filter(([name]) => name !== file.name)))
    }
    onBusy?.(false)
  }

  const move = (index: number, step: number) =>
    onChange((current) => {
      const next = [...current]
      const [item] = next.splice(index, 1)
      next.splice(index + step, 0, item)
      return next
    })

  return (
    <div
      className="gallery-editor"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        void upload([...event.dataTransfer.files])
      }}
    >
      <ol className="gallery">
        {items.map((item, index) => (
          <li key={item.key}>
            <img src={resolveUrl(item.image_url) ?? ''} alt="" loading="lazy" />
            <span className="gallery-order">{index + 1}</span>
            <input value={item.alt_text} onChange={(event) => onChange((current) => current.map((entry) => (entry.key === item.key ? { ...entry, alt_text: event.target.value } : entry)))} aria-label={`Description of image ${index + 1}`} placeholder="Describe this image" />
            <span className="row-actions">
              <IconButton icon="chevronLeft" label="Move earlier" disabled={index === 0} onClick={() => move(index, -1)} />
              <IconButton icon="chevronRight" label="Move later" disabled={index === items.length - 1} onClick={() => move(index, 1)} />
              <IconButton icon="trash" tone="danger" label={`Remove image ${index + 1}`} onClick={() => onChange((current) => current.filter((entry) => entry.key !== item.key))} />
            </span>
          </li>
        ))}
      </ol>
      {Object.entries(uploads).map(([name, percent]) => (
        <p key={name} className="upload-row">
          {name}
          <progress max={100} value={percent} aria-label={`Uploading ${name}`} />
          {percent}%
        </p>
      ))}
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES}
        multiple
        className="sr-only"
        aria-label="Upload gallery images"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = ''
          void upload(files)
        }}
      />
      <div className="dropzone-actions">
        <Button variant="outline" size="sm" icon="upload" onClick={() => input.current?.click()}>
          Upload images
        </Button>
        <Button variant="ghost" size="sm" icon="media" onClick={() => setPicking(true)}>
          Add from library
        </Button>
        <span className="field-hint">Drag files here. The order shown is the order on the website.</span>
      </div>
      {picking && (
        <MediaPicker
          accept={IMAGE_TYPES}
          onClose={() => setPicking(false)}
          onPick={(url) => {
            add(url, '')
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}
