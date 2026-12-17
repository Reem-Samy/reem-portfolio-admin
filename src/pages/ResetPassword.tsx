import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/context'
import { AuthScreen } from '../layout/AuthScreen'
import { passwordProblem } from '../lib/password'
import { supabase } from '../lib/supabase'
import { Button } from '../ui/Button'
import { Notice } from '../ui/Feedback'
import { Password } from '../ui/Fields'
import { useToast } from '../ui/toast-context'

export function ResetPasswordPage() {
  const { session, status, finishRecovery } = useAuth()
  const navigate = useNavigate()
  const notify = useToast()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const problem = passwordProblem(password, confirm)
    setErrors(problem ?? {})
    if (problem) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setErrors({ form: error.message })
    finishRecovery()
    notify.success('Your password has been changed.')
    void navigate('/', { replace: true })
  }

  if (status !== 'loading' && !session) {
    return (
      <AuthScreen title="Link expired" lede="This reset link is no longer valid. Request a new one.">
        <Link className="auth-link" to="/forgot-password">
          Request a new link
        </Link>
      </AuthScreen>
    )
  }

  return (
    <AuthScreen title="New password" lede="Choose a new password for your administrator account.">
      <form className="auth-form" onSubmit={(event) => void submit(event)} noValidate>
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        <Password label="New password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} error={errors.password} hint="At least 10 characters, with a number." />
        <Password label="Repeat new password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} error={errors.confirm} />
        <Button type="submit" busy={busy} icon="check">
          Save password
        </Button>
      </form>
    </AuthScreen>
  )
}
