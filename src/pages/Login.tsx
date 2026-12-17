import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { env } from '../config/env'
import { AuthScreen } from '../layout/AuthScreen'
import { supabase } from '../lib/supabase'
import { Button } from '../ui/Button'
import { Notice } from '../ui/Feedback'
import { Input, Password } from '../ui/Fields'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    if (next.email || next.password) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      setErrors({ form: error.message === 'Invalid login credentials' ? 'That email and password do not match.' : error.message })
      setBusy(false)
    }
  }

  return (
    <AuthScreen title="Sign in" lede="Use your administrator account to manage the portfolio.">
      <form className="auth-form" onSubmit={(event) => void submit(event)} noValidate>
        {!env.configured && <Notice tone="error">Supabase is not configured. Add the values from .env.example and rebuild.</Notice>}
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        <Input label="Email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} error={errors.email} />
        <Password label="Password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} error={errors.password} />
        <Link className="auth-link" to="/forgot-password">
          Forgot your password?
        </Link>
        <Button type="submit" busy={busy} icon="lock">
          Sign in
        </Button>
      </form>
    </AuthScreen>
  )
}
