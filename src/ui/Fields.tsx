import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Icon } from './Icon'

interface Wrap {
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  wide?: boolean
}

export function FieldShell({ label, hint, error, required, wide, id, children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className="field" data-wide={wide || undefined}>
      <label htmlFor={id}>
        {label}
        {required && <span className="accent"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-note`} role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p className="field-hint" id={`${id}-note`}>
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function Input({ label, hint, error, wide, ...rest }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <FieldShell {...{ label, hint, error, wide, id }} required={rest.required}>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={`${id}-note`} {...rest} required={undefined} />
    </FieldShell>
  )
}

export function Password({ label, hint, error, ...rest }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  const [shown, setShown] = useState(false)
  return (
    <FieldShell {...{ label, hint, error, id }} required={rest.required}>
      <div className="input-group">
        <input id={id} aria-invalid={error ? true : undefined} aria-describedby={`${id}-note`} {...rest} type={shown ? 'text' : 'password'} required={undefined} />
        <button type="button" className="icon-button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown}>
          <Icon name={shown ? 'eyeOff' : 'eye'} />
        </button>
      </div>
    </FieldShell>
  )
}

export function Textarea({ label, hint, error, wide, ...rest }: Wrap & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <FieldShell {...{ label, hint, error, wide, id }} required={rest.required}>
      <textarea id={id} rows={4} aria-invalid={error ? true : undefined} aria-describedby={`${id}-note`} {...rest} required={undefined} />
    </FieldShell>
  )
}

export function Select({ label, hint, error, wide, children, ...rest }: Wrap & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <FieldShell {...{ label, hint, error, wide, id }} required={rest.required}>
      <select id={id} aria-invalid={error ? true : undefined} aria-describedby={`${id}-note`} {...rest} required={undefined}>
        {children}
      </select>
    </FieldShell>
  )
}

export function Switch({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (checked: boolean) => void; hint?: string }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="switch-track" aria-hidden="true" />
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  )
}

export function Chips<T extends string | number>({ label, options, selected, onChange, hint, error }: { label: string; options: { value: T; label: string }[]; selected: T[]; onChange: (next: T[]) => void; hint?: string; error?: string }) {
  return (
    <fieldset className="field" data-wide>
      <legend>{label}</legend>
      <div className="chips">
        {options.map((option) => {
          const on = selected.includes(option.value)
          return (
            <button key={option.value} type="button" className="chip" aria-pressed={on} onClick={() => onChange(on ? selected.filter((value) => value !== option.value) : [...selected, option.value])}>
              {on && <Icon name="check" size={13} />}
              {option.label}
            </button>
          )
        })}
        {options.length === 0 && <p className="field-hint">Nothing to choose from yet.</p>}
      </div>
      {error ? <p className="field-error" role="alert">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </fieldset>
  )
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="searchbox">
      <Icon name="search" />
      <span className="sr-only">{placeholder}</span>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  )
}
