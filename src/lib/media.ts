import { env } from '../config/env'
import manifest from './site-media.json'
import { supabase } from './supabase'
import { slugify } from './format'

export const BUCKET = 'portfolio-media'
export const MAX_UPLOAD = 25 * 1024 * 1024
export const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/avif'
export const MEDIA_TYPES = `${IMAGE_TYPES},video/mp4,video/webm,application/pdf,model/gltf-binary`

export interface SiteAsset {
  path: string
  group: string
  name: string
  size: number
}

export const siteAssets = manifest as SiteAsset[]

const COVERS: Record<string, string> = {
  'dashboard-platform': 'dashboard-platform/analytics.webp',
  cybershield: 'cybershield/incident.webp',
  'smart-watch': 'smart-watch/mockup-heart-rate.webp',
  'robo-ra': 'robo-ra/gameplay.webp',
  'wellness-hub': 'wellness-hub/home.webp',
  'low-poly-car': 'low-poly-car/render.webp',
}

export function resolveUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (/^(https?:|blob:|data:)/i.test(url)) return url
  if (url.startsWith('/site-media/')) return url
  return `${env.portfolioUrl}/${url.replace(/^\//, '')}`
}

export function projectCover(project: { slug: string; thumbnail_url: string | null; image: string | null }) {
  const stored = resolveUrl(project.thumbnail_url ?? project.image)
  if (stored) return stored
  const bundled = COVERS[project.slug]
  return bundled ? `/site-media/${bundled}` : null
}

export const bundledGallery = (slug: string) => siteAssets.filter((asset) => asset.group === slug && !asset.name.startsWith('site-'))

export const isImage = (value: string) => /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(value)
export const isVideo = (value: string) => /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(value)
export const isPdf = (value: string) => /\.pdf(\?.*)?$/i.test(value)

export const publicUrl = (path: string) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

export function storagePath(url: string | null | undefined): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`
  const at = url?.indexOf(marker) ?? -1
  return at < 0 || !url ? null : decodeURIComponent(url.slice(at + marker.length).split('?')[0])
}

export function uploadPath(folder: string, file: File) {
  const dot = file.name.lastIndexOf('.')
  const base = slugify(dot > 0 ? file.name.slice(0, dot) : file.name) || 'file'
  const extension = dot > 0 ? file.name.slice(dot + 1).toLowerCase() : 'bin'
  return `${slugify(folder) || 'uploads'}/${Date.now().toString(36)}-${base}.${extension}`
}

export function validateFile(file: File, accept: string) {
  const type = file.type || (file.name.toLowerCase().endsWith('.glb') ? 'model/gltf-binary' : '')
  if (!accept.split(',').includes(type)) return `${file.name}: this file type is not supported here.`
  if (file.size > MAX_UPLOAD) return `${file.name}: files must be 25 MB or smaller.`
  return null
}

export async function uploadFile(path: string, file: File, onProgress?: (percent: number) => void, replace = false): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Your session has expired. Sign in again.')
  const type = file.type || (file.name.toLowerCase().endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream')
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `${env.supabaseUrl}/storage/v1/object/${BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`)
    request.setRequestHeader('authorization', `Bearer ${token}`)
    request.setRequestHeader('apikey', env.supabaseKey)
    request.setRequestHeader('content-type', type)
    request.setRequestHeader('cache-control', 'max-age=3600')
    if (replace) request.setRequestHeader('x-upsert', 'true')
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve()
      else {
        let message = `Upload failed (${request.status}).`
        try {
          message = (JSON.parse(request.responseText) as { message?: string }).message ?? message
        } catch {
          message = `Upload failed (${request.status}).`
        }
        reject(new Error(message))
      }
    }
    request.onerror = () => reject(new Error('The upload was interrupted. Check your connection.'))
    request.send(file)
  })
  return publicUrl(path)
}

export async function removeFiles(paths: string[]) {
  if (!paths.length) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) throw new Error(`Could not delete the file: ${error.message}`)
}

export interface StoredFile {
  path: string
  name: string
  folder: string
  size: number
  type: string
  updated: string
  url: string
}

export async function listStoredFiles(prefix = '', depth = 0): Promise<StoredFile[]> {
  const { data, error } = await supabase.storage.from(BUCKET).list(prefix, { limit: 1000, sortBy: { column: 'name', order: 'asc' } })
  if (error) throw new Error(`Could not list the media files: ${error.message}`)
  const files: StoredFile[] = []
  for (const entry of data ?? []) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.id === null) {
      if (depth < 4) files.push(...(await listStoredFiles(path, depth + 1)))
      continue
    }
    if (entry.name === '.emptyFolderPlaceholder') continue
    const meta = (entry.metadata ?? {}) as { size?: number; mimetype?: string }
    files.push({
      path,
      name: entry.name,
      folder: prefix || '(root)',
      size: meta.size ?? 0,
      type: meta.mimetype ?? '',
      updated: entry.updated_at ?? entry.created_at ?? '',
      url: publicUrl(path),
    })
  }
  return files
}
