import { useState, type FormEvent, type ReactNode } from 'react'
import { describeError } from '../lib/api'
import type { Row } from '../lib/types'
import { Button } from '../ui/Button'
import { Notice } from '../ui/Feedback'
import { ConfirmDialog, Modal } from '../ui/Modal'
import { useToast } from '../ui/toast-context'
import { FieldSet } from './FieldSet'
import { validateFields, type Errors, type FieldDef } from './fields'

interface EditorProps {
  title: string
  fields: FieldDef[]
  initial: Row
  success: string
  validate?: (values: Row) => Errors
  onSave: (values: Row) => Promise<void>
  onClose: () => void
  children?: ReactNode
}

export function EditorDrawer({ title, fields, initial, success, validate, onSave, onClose, children }: EditorProps) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const notify = useToast()
  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const close = () => (dirty ? setDiscarding(true) : onClose())

  const submit = async (event?: FormEvent) => {
    event?.preventDefault()
    const problems = { ...validateFields(fields, values), ...validate?.(values) }
    setErrors(problems)
    setFailure(Object.keys(problems).length ? 'Check the highlighted fields.' : '')
    if (Object.keys(problems).length) return
    setBusy(true)
    try {
      await onSave(values)
      notify.success(success)
      onClose()
    } catch (error) {
      setFailure(describeError(error))
      setBusy(false)
    }
  }

  return (
    <>
      <Modal
        title={title}
        variant="drawer"
        onClose={close}
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button busy={busy} icon="check" onClick={() => void submit()}>
              Save
            </Button>
          </>
        }
      >
        <form onSubmit={(event) => void submit(event)} noValidate>
          {failure && <Notice tone="error">{failure}</Notice>}
          <FieldSet
            fields={fields}
            values={values}
            errors={errors}
            onChange={(name, value) => {
              setValues((current) => ({ ...current, [name]: value }))
              setErrors((current) => ({ ...current, [name]: '' }))
            }}
          />
          {children}
          <button type="submit" hidden />
        </form>
      </Modal>
      {discarding && (
        <ConfirmDialog title="Discard changes?" confirmLabel="Discard" onConfirm={onClose} onClose={() => setDiscarding(false)}>
          <p>Your edits have not been saved.</p>
        </ConfirmDialog>
      )}
    </>
  )
}
