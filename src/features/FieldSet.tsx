import type { Row } from '../lib/types'
import { text } from '../lib/format'
import { Chips, Input, Select, Switch, Textarea } from '../ui/Fields'
import { FileField } from '../ui/FileField'
import type { Errors, FieldDef } from './fields'

interface FieldSetProps {
  fields: FieldDef[]
  values: Row
  errors: Errors
  onChange: (name: string, value: unknown) => void
}

export function FieldSet({ fields, values, errors, onChange }: FieldSetProps) {
  return (
    <div className="form-grid">
      {fields.map((field) => {
        if (field.show && !field.show(values)) return null
        const value = values[field.name]
        const shared = { label: field.label, hint: field.hint, error: errors[field.name], wide: field.wide, required: field.required }
        switch (field.type) {
          case 'switch':
            return <Switch key={field.name} label={field.label} hint={field.hint} checked={Boolean(value)} onChange={(next) => onChange(field.name, next)} />
          case 'chips':
            return (
              <Chips
                key={field.name}
                label={field.label}
                hint={field.hint}
                options={field.options ?? []}
                selected={((value as unknown[]) ?? []).map(text)}
                error={errors[field.name]}
                onChange={(next) => {
                  onChange(field.name, next)
                  if (field.exclusiveWith) {
                    const other = ((values[field.exclusiveWith] as unknown[]) ?? []).map(text)
                    if (other.some((item) => next.includes(item))) onChange(field.exclusiveWith, other.filter((item) => !next.includes(item)))
                  }
                }}
              />
            )
          case 'file':
            return (
              <FileField key={field.name} label={field.label} hint={field.hint} value={text(value)} onChange={(next) => onChange(field.name, next)} folder={field.folder ?? 'uploads'} accept={field.accept} />
            )
          case 'textarea':
          case 'lines':
            return <Textarea key={field.name} {...shared} wide value={text(value)} onChange={(event) => onChange(field.name, event.target.value)} />
          case 'select':
            return (
              <Select key={field.name} {...shared} value={text(value)} onChange={(event) => onChange(field.name, event.target.value)}>
                {!field.required && <option value="">None</option>}
                {field.required && !text(value) && <option value="">Choose…</option>}
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )
          default:
            return (
              <Input
                key={field.name}
                {...shared}
                type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : 'text'}
                min={field.type === 'number' ? 0 : undefined}
                inputMode={field.type === 'url' ? 'url' : undefined}
                value={text(value)}
                onChange={(event) => onChange(field.name, event.target.value)}
              />
            )
        }
      })}
    </div>
  )
}
