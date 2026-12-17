import type { FieldDef } from '../features/fields'
import { SimpleCollection, type Ordered } from '../features/SimpleCollection'

interface Service extends Ordered {
  title: string
  description: string | null
  deliverables: string[] | null
  icon_url: string | null
}

const FIELDS: FieldDef[] = [
  { name: 'title', label: 'Title', type: 'text', required: true, max: 80 },
  { name: 'description', label: 'Description', type: 'textarea', required: true, max: 400 },
  { name: 'deliverables', label: 'Deliverables', type: 'lines', hint: 'One per line.' },
  { name: 'icon_url', label: 'Icon', type: 'file', folder: 'services' },
]

export function ServicesPage() {
  return (
    <SimpleCollection<Service>
      table="services"
      noun="service"
      header={{ eyebrow: 'What you offer', title: 'Studio', accent: 'services.', description: 'Listed on the Services page in this order. Contact form messages are matched to a service by name.' }}
      rowTitle={(service) => service.title}
      search={(service) => `${service.title} ${service.description ?? ''}`}
      fields={FIELDS}
      columns={[
        { label: 'Service', grow: true, sort: (service) => service.title, render: (service) => <strong>{service.title}</strong> },
        { label: 'Description', render: (service) => service.description },
        { label: 'Deliverables', render: (service) => service.deliverables?.length ?? 0 },
      ]}
      deleteInfo={() => <p>Messages that asked about this service are kept; only the link to the service is cleared.</p>}
    />
  )
}
