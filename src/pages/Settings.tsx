import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/context'
import { env } from '../config/env'
import { describeError, list, updateRow } from '../lib/api'
import { formatDateTime, initials, plural } from '../lib/format'
import { passwordProblem } from '../lib/password'
import { readPreferences, savePreferences, type Preferences } from '../lib/preferences'
import { supabase } from '../lib/supabase'
import type { AdminProfile, Project } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Button, ExternalButton } from '../ui/Button'
import { ErrorState, Notice, PageHeader, Skeleton } from '../ui/Feedback'
import { Input, Password, Select, Switch } from '../ui/Fields'
import { ConfirmDialog } from '../ui/Modal'
import { useToast } from '../ui/toast-context'

function Account() {
  const { admin, session, refresh } = useAuth()
  const [name, setName] = useState(admin?.full_name ?? '')
  const [busy, setBusy] = useState(false)
  const notify = useToast()

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!admin || !name.trim()) return
    setBusy(true)
    try {
      await updateRow('admin_profiles', 'id', admin.id, { full_name: name.trim() })
      notify.success('Account updated.')
      refresh()
    } catch (error) {
      notify.error(describeError(error))
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <h2>Administrator account</h2>
      <form className="stack" onSubmit={(event) => void save(event)}>
        <Input label="Display name" value={name} maxLength={100} required onChange={(event) => setName(event.target.value)} />
        <Input label="Sign-in email" value={session?.user.email ?? ''} readOnly />
        <p className="field-hint">Last signed in {formatDateTime(session?.user.last_sign_in_at)}</p>
        <Button type="submit" busy={busy} disabled={!name.trim() || name.trim() === admin?.full_name} icon="check">
          Save name
        </Button>
      </form>
    </section>
  )
}

function Security() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const notify = useToast()

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const problem = passwordProblem(password, confirm)
    setErrors(problem ?? {})
    if (problem) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setErrors({ form: error.message })
    setPassword('')
    setConfirm('')
    notify.success('Your password has been changed.')
  }

  return (
    <section className="panel">
      <h2>Change password</h2>
      <form className="stack" onSubmit={(event) => void submit(event)} noValidate>
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        <Password label="New password" autoComplete="new-password" value={password} error={errors.password} hint="At least 10 characters, with a number." onChange={(event) => setPassword(event.target.value)} />
        <Password label="Repeat new password" autoComplete="new-password" value={confirm} error={errors.confirm} onChange={(event) => setConfirm(event.target.value)} />
        <Button type="submit" busy={busy} disabled={!password} icon="lock">
          Update password
        </Button>
      </form>
    </section>
  )
}

function Sessions() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const notify = useToast()
  const [everywhere, setEverywhere] = useState(false)

  const leave = async (scope: 'local' | 'global' | 'others') => {
    try {
      await signOut(scope)
      if (scope === 'others') notify.success('Signed out on your other devices.')
      else void navigate('/login', { replace: true })
    } catch (error) {
      notify.error(describeError(error))
    }
  }

  return (
    <section className="panel">
      <h2>Sessions</h2>
      <p>You stay signed in on this device until you sign out.</p>
      <div className="inbox-actions panel-action">
        <Button variant="outline" icon="logout" onClick={() => void leave('local')}>
          Sign out
        </Button>
        <Button variant="ghost" onClick={() => void leave('others')}>
          Sign out other devices
        </Button>
        <Button variant="danger" onClick={() => setEverywhere(true)}>
          Sign out everywhere
        </Button>
      </div>
      {everywhere && (
        <ConfirmDialog title="Sign out everywhere?" confirmLabel="Sign out everywhere" onConfirm={() => void leave('global')} onClose={() => setEverywhere(false)}>
          <p>Every device, including this one, will need to sign in again.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}

function Display() {
  const [preferences, setPreferences] = useState(readPreferences)
  const change = (next: Partial<Preferences>) => setPreferences(savePreferences(next))

  return (
    <section className="panel">
      <h2>Dashboard preferences</h2>
      <div className="stack">
        <Select label="Default project view" value={preferences.projectView} onChange={(event) => change({ projectView: event.target.value as Preferences['projectView'] })}>
          <option value="table">Table</option>
          <option value="grid">Grid</option>
        </Select>
        <Select label="Rows per page" value={preferences.pageSize} onChange={(event) => change({ pageSize: Number(event.target.value) })}>
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
        </Select>
        <Switch label="Reduce motion" hint="Turns off transitions and animations." checked={preferences.reduceMotion} onChange={(reduceMotion) => change({ reduceMotion })} />
        <p className="field-hint">Saved in this browser.</p>
      </div>
    </section>
  )
}

function Administrators() {
  const { data, error, loading, reload } = useLoad(async () => {
    const [admins, projects] = await Promise.all([list<AdminProfile>('admin_profiles', ['created_at']), list<Project>('projects', ['id'])])
    return { admins, projects }
  })

  return (
    <section className="panel">
      <h2>Administrators</h2>
      {loading && <Skeleton rows={2} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      <ul className="feed">
        {data?.admins.map((admin) => (
          <li key={admin.id}>
            <span className="media-cell">
              <span className="avatar">{initials(admin.full_name)}</span>
              <span>
                {admin.full_name}
                <small>{admin.role}</small>
              </span>
            </span>
            <span>{plural(data.projects.filter((project) => project.managed_by === admin.id).length, 'project')} managed</span>
          </li>
        ))}
      </ul>
      <p className="field-hint">Each project records the administrator who manages it. Accounts are created in Supabase.</p>
    </section>
  )
}

export function SettingsPage() {
  return (
    <>
      <PageHeader eyebrow="Your workspace" title="Account" accent="settings." actions={<ExternalButton href={env.portfolioUrl}>View portfolio</ExternalButton>} />
      <div className="board">
        <Account />
        <Security />
        <Display />
        <Sessions />
        <div className="board-wide">
          <Administrators />
        </div>
      </div>
    </>
  )
}
