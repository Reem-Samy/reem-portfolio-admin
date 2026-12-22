import { isUrl, orNull, text } from '../lib/format'
import type { Row } from '../lib/types'

export interface Option {
  value: string
  label: string
}

export interface FieldDef {
  name: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'date' | 'url' | 'email' | 'select' | 'switch' | 'lines' | 'file' | 'chips'
  required?: boolean
  hint?: string
  wide?: boolean
  max?: number
  options?: Option[]
  accept?: string
  folder?: string
  show?: (values: Row) => boolean
  exclusiveWith?: string
}

export type Errors = Record<string, string>

export function validateFields(fields: FieldDef[], values: Row): Errors {
  const errors: Errors = {}
  for (const field of fields) {
    if (field.show && !field.show(values)) continue
    if (field.type === 'switch' || field.type === 'chips') continue
    const value = text(values[field.name]).trim()
    if (field.required && !value) errors[field.name] = `${field.label} is required.`
    else if (value && field.max && value.length > field.max) errors[field.name] = `Keep this under ${field.max} characters.`
    else if (value && field.type === 'number' && !/^\d+$/.test(value)) errors[field.name] = 'Enter a whole number, 0 or higher.'
    else if (value && field.type === 'url' && !isUrl(value)) errors[field.name] = 'Enter a full address starting with https://'
    else if (value && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field.name] = 'Enter a valid email address.'
  }
  return errors
}

export const toLines = (value: unknown) => (Array.isArray(value) ? value.map(text).join('\n') : text(value))

export const fromLines = (value: unknown) =>
  text(value)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

export function toValues(fields: FieldDef[], row: object | null, defaults: Row = {}): Row {
  const source = (row ?? defaults) as Row
  return Object.fromEntries(
    fields.map((field): [string, unknown] => {
      const value: unknown = source[field.name] ?? defaults[field.name]
      if (field.type === 'switch') return [field.name, Boolean(value)]
      if (field.type === 'chips') return [field.name, Array.isArray(value) ? (value as unknown[]) : []]
      if (field.type === 'lines') return [field.name, toLines(value)]
      return [field.name, text(value)]
    }),
  )
}

export function fromValues(fields: FieldDef[], values: Row, keepAsText: string[] = []): Row {
  return Object.fromEntries(
    fields.map((field): [string, unknown] => {
      const value: unknown = values[field.name]
      if (field.type === 'switch' || field.type === 'chips') return [field.name, value]
      if (field.type === 'lines') return [field.name, keepAsText.includes(field.name) ? fromLines(value).join('\n') || null : fromLines(value)]
      if (field.type === 'number') return [field.name, orNull(value) === null ? null : Number(value)]
      return [field.name, orNull(value)]
    }),
  )
}
