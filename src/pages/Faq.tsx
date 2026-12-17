import { useState } from 'react'
import { Collection } from '../features/Collection'
import { fromValues, toValues, type FieldDef } from '../features/fields'
import { deleteRow, insertRow, list, updateRow } from '../lib/api'
import { plural, slugify, text } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { Badge, PageHeader } from '../ui/Feedback'

interface Topic {
  id: number
  slug: string
  title: string
  icon: string | null
  sort_order: number
}

interface Question {
  id: number
  category_id: number
  question: string
  answer: string
  sort_order: number
  is_published: boolean
  show_on_contact: boolean
}

async function load() {
  const [topics, questions] = await Promise.all([list<Topic>('faq_categories', ['sort_order', 'id']), list<Question>('faqs', ['sort_order', 'id'])])
  return { topics, questions }
}

const TOPIC_FIELDS: FieldDef[] = [
  { name: 'title', label: 'Topic name', type: 'text', required: true, max: 60 },
  { name: 'icon', label: 'Icon outline (SVG path)', type: 'text', max: 2000, hint: 'Optional. Path data drawn on a 24 by 24 grid.' },
]

const after = (items: { sort_order: number }[]) => Math.max(0, ...items.map((item) => item.sort_order)) + 1

export function FaqPage() {
  const { data, error, loading, reload } = useLoad(load)
  const [tab, setTab] = useState<'questions' | 'topics'>('questions')
  const [topic, setTopic] = useState('')
  const names = new Map(data?.topics.map((item) => [item.id, item.title]))
  const count = (item: Topic) => data?.questions.filter((question) => question.category_id === item.id).length ?? 0
  const current = data?.topics.find((item) => String(item.id) === topic)

  const fields: FieldDef[] = [
    { name: 'category_id', label: 'Topic', type: 'select', required: true, options: data?.topics.map((item) => ({ value: String(item.id), label: item.title })) },
    { name: 'question', label: 'Question', type: 'text', required: true, max: 200, wide: true },
    { name: 'answer', label: 'Answer', type: 'textarea', required: true, max: 2000, hint: 'Leave an empty line between paragraphs.' },
    { name: 'is_published', label: 'Published on the FAQ page', type: 'switch' },
    { name: 'show_on_contact', label: 'Also show on the Contact page', type: 'switch' },
  ]

  const tabs = (
    <span className="segmented" role="group" aria-label="Section">
      <button type="button" aria-pressed={tab === 'questions'} onClick={() => setTab('questions')}>
        Questions
      </button>
      <button type="button" aria-pressed={tab === 'topics'} onClick={() => setTab('topics')}>
        Topics
      </button>
    </span>
  )

  return (
    <>
      <PageHeader eyebrow="Help visitors" title="Frequently asked" accent="questions." description="Questions are grouped by topic. Choose one topic to change the order of its questions." />
      <div className="toolbar">{tabs}</div>
      {tab === 'questions' ? (
        <Collection<Question>
          key={`questions-${topic}`}
          noun="question"
          rows={data?.questions.filter((item) => !topic || String(item.category_id) === topic)}
          loading={loading}
          error={error}
          reload={reload}
          reorder={current ? 'faqs' : undefined}
          rowId={(item) => item.id}
          rowTitle={(item) => item.question}
          search={(item) => `${item.question} ${item.answer}`}
          addDisabled={data && data.topics.length === 0 ? 'Add a topic first' : undefined}
          toolbar={
            <select aria-label="Topic" value={topic} onChange={(event) => setTopic(event.target.value)}>
              <option value="">All topics</option>
              {data?.topics.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          }
          columns={[
            { label: 'Question', grow: true, sort: (item) => item.question, render: (item) => <strong>{item.question}</strong> },
            { label: 'Topic', sort: (item) => names.get(item.category_id) ?? '', render: (item) => names.get(item.category_id) },
            { label: 'Contact page', render: (item) => (item.show_on_contact ? 'Yes' : '—') },
            { label: 'Status', render: (item) => <Badge tone={item.is_published ? 'Published' : 'Draft'}>{item.is_published ? 'Published' : 'Hidden'}</Badge> },
          ]}
          fields={fields}
          values={(row) => toValues(fields, row, { category_id: topic, is_published: true, show_on_contact: false })}
          validate={(values, row): Record<string, string> =>
            data?.questions.some((item) => item.id !== row?.id && String(item.category_id) === values.category_id && item.question.toLowerCase() === text(values.question).trim().toLowerCase())
              ? { question: 'This question is already in the topic.' }
              : {}
          }
          save={async (values, row) => {
            const record = { ...fromValues(fields, values), category_id: Number(values.category_id) }
            if (row) await updateRow('faqs', 'id', row.id, record)
            else await insertRow('faqs', { ...record, sort_order: after((data?.questions ?? []).filter((item) => item.category_id === record.category_id)) })
          }}
          remove={(item) => deleteRow('faqs', 'id', item.id)}
        />
      ) : (
        <Collection<Topic>
          key="topics"
          noun="topic"
          rows={data?.topics}
          loading={loading}
          error={error}
          reload={reload}
          reorder="faq_categories"
          rowId={(item) => item.id}
          rowTitle={(item) => item.title}
          search={(item) => item.title}
          columns={[
            { label: 'Topic', grow: true, render: (item) => <strong>{item.title}</strong> },
            { label: 'Questions', render: count },
          ]}
          fields={TOPIC_FIELDS}
          validate={(values, row): Record<string, string> => (data?.topics.some((item) => item.id !== row?.id && item.slug === slugify(text(values.title))) ? { title: 'This topic already exists.' } : {})}
          save={async (values, row) => {
            const record = fromValues(TOPIC_FIELDS, values)
            if (row) await updateRow('faq_categories', 'id', row.id, record)
            else await insertRow('faq_categories', { ...record, slug: slugify(text(values.title)), sort_order: after(data?.topics ?? []) })
          }}
          remove={(item) => deleteRow('faq_categories', 'id', item.id)}
          deleteInfo={(item) => <p>Its {plural(count(item), 'question')} will be deleted too.</p>}
        />
      )}
    </>
  )
}
