import { useId, useRef, useState } from 'react'
import { IMAGE_TYPES, isImage, isVideo, resolveUrl, uploadFile, uploadPath, validateFile } from '../lib/media'
import { describeError } from '../lib/api'
import { Button } from './Button'
import { Icon } from './Icon'
import { MediaPicker } from './MediaPicker'

interface FileFieldProps {
  label: string
  value: string
  onChange: (url: string) => void
  folder: string
  accept?: string
  hint?: string
}

export function FileField({ label, value, onChange, folder, accept = IMAGE_TYPES, hint }: FileFieldProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [picking, setPicking] = useState(false)
  const preview = resolveUrl(value)

  const upload = async (file: File | undefined) => {
    if (!file) return
    const problem = validateFile(file, accept)
    if (problem) return setError(problem)
    setError('')
    setProgress(0)
    try {
      onChange(await uploadFile(uploadPath(folder, file), file, setProgress))
    } catch (failure) {
      setError(describeError(failure))
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="field" data-wide data-invalid={error ? true : undefined}>
      <label htmlFor={id}>{label}</label>
      <div
        className="dropzone"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          void upload(event.dataTransfer.files[0])
        }}
      >
        <div className="dropzone-preview">
          {preview && isVideo(preview) ? <video src={preview} muted /> : preview && (isImage(preview) || preview.startsWith('blob:')) ? <img src={preview} alt="" /> : <Icon name={preview ? 'cases' : 'media'} size={28} />}
        </div>
        <div className="dropzone-actions">
          <input ref={input} id={id} type="file" accept={accept} className="sr-only" onChange={(event) => void upload(event.target.files?.[0]).then(() => (event.target.value = ''))} />
          <Button variant="outline" size="sm" icon="upload" busy={progress !== null} onClick={() => input.current?.click()}>
            {progress !== null ? `Uploading ${progress}%` : 'Upload'}
          </Button>
          <Button variant="ghost" size="sm" icon="media" onClick={() => setPicking(true)}>
            Choose from library
          </Button>
          {value && (
            <Button variant="ghost" size="sm" icon="close" onClick={() => onChange('')}>
              Clear
            </Button>
          )}
        </div>
        {progress !== null && <progress max={100} value={progress} aria-label="Upload progress" />}
      </div>
      <input className="url-input" type="text" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Or paste an address" aria-label={`${label} address`} />
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="field-hint">{hint}</p>
      )}
      {picking && (
        <MediaPicker
          accept={accept}
          onClose={() => setPicking(false)}
          onPick={(url) => {
            onChange(url)
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}
