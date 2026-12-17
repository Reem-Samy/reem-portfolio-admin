import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AuthScreen } from '../layout/AuthScreen'
import { supabase } from '../lib/supabase'
import { Button } from '../ui/Button'
import { Notice } from '../ui/Feedback'
import { Input } from '../ui/Fields'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFailure('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.')
    setError('')
    setBusy(true)
    const { error: problem } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` })
    setBusy(false)
    if (problem) return setFailure(problem.message)
    setSent(true)
  }

  return (
    <AuthScreen title="Reset password" lede="We will email you a link to choose a new password.">
      {sent ? (
        <Notice>If {email.trim()} is an account here, a reset link is on its way. Open it on this device.</Notice>
      ) : (
        <form className="auth-form" onSubmit={(event) => void submit(event)} noValidate>
          {failure && <Notice tone="error">{failure}</Notice>}
          <Input label="Email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} error={error} />
          <Button type="submit" busy={busy} icon="messages">
            Send reset link
          </Button>
        </form>
      )}
      <Link className="auth-link" to="/login">
        Back to sign in
      </Link>
    </AuthScreen>
  )
}
