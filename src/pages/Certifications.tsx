import type { FieldDef } from '../features/fields'
import { SimpleCollection, type Ordered } from '../features/SimpleCollection'
import { formatDate } from '../lib/format'
import { IMAGE_TYPES, resolveUrl } from '../lib/media'

interface Certification extends Ordered {
  title: string
  issuer: string | null
  issue_date: string | null
  certificate_url: string | null
}

const FIELDS: FieldDef[] = [
  { name: 'title', label: 'Title', type: 'text', required: true, max: 160 },
  { name: 'issuer', label: 'Issuing organisation', type: 'text', required: true, max: 100 },
  { name: 'issue_date', label: 'Issue date', type: 'date' },
  { name: 'description', label: 'Description', type: 'textarea', max: 500 },
  { name: 'certificate_url', label: 'Certificate file or link', type: 'file', folder: 'certifications', accept: `${IMAGE_TYPES},application/pdf` },
  { name: 'image_url', label: 'Image', type: 'file', folder: 'certifications' },
  { name: 'logo_key', label: 'Built-in logo', type: 'select', options: [{ value: 'coursera', label: 'Coursera' }, { value: 'cyshield', label: 'CyShield' }] },
]

export function CertificationsPage() {
  return (
    <SimpleCollection<Certification>
      table="certifications"
      noun="certification"
      header={{ eyebrow: 'Credentials', title: 'Your', accent: 'certifications.', description: 'Shown on the resume, in this order.' }}
      rowTitle={(item) => item.title}
      search={(item) => `${item.title} ${item.issuer ?? ''}`}
      fields={FIELDS}
      columns={[
        { label: 'Certification', grow: true, sort: (item) => item.title, render: (item) => <strong>{item.title}</strong> },
        { label: 'Issuer', sort: (item) => item.issuer ?? '', render: (item) => item.issuer },
        { label: 'Issued', sort: (item) => item.issue_date ?? '', render: (item) => formatDate(item.issue_date) },
        {
          label: 'Certificate',
          render: (item) =>
            item.certificate_url ? (
              <a href={resolveUrl(item.certificate_url) ?? ''} target="_blank" rel="noreferrer">
                Open
              </a>
            ) : (
              '—'
            ),
        },
      ]}
    />
  )
}
