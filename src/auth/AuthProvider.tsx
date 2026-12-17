import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { AdminProfile } from '../lib/types'
import { AuthContext, type AuthState, type AuthStatus } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [check, setCheck] = useState<{ user: string; admin: AdminProfile | null; failed: boolean } | null>(null)
  const [recovering, setRecovering] = useState(() => window.location.hash.includes('type=recovery'))
  const [attempt, setAttempt] = useState(0)
  const userId = session?.user.id

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return
    let active = true
    void supabase
      .from('admin_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (active) setCheck({ user: userId, admin: (data as AdminProfile | null) ?? null, failed: Boolean(error) })
      })
    return () => {
      active = false
    }
  }, [userId, attempt])

  const signOut = useCallback(async (scope: 'local' | 'global' | 'others' = 'local') => {
    const { error } = await supabase.auth.signOut({ scope })
    if (error && scope !== 'local') throw new Error(error.message)
    if (scope !== 'others') {
      setSession(null)
      setCheck(null)
    }
  }, [])
  const refresh = useCallback(() => {
    setCheck(null)
    setAttempt((value) => value + 1)
  }, [])
  const finishRecovery = useCallback(() => setRecovering(false), [])

  const value = useMemo<AuthState>(() => {
    let status: AuthStatus = 'loading'
    if (session === null) status = 'signed-out'
    else if (session && check?.user === session.user.id) status = check.failed ? 'error' : check.admin ? 'admin' : 'unauthorised'
    return { status, session: session ?? null, admin: status === 'admin' ? (check?.admin ?? null) : null, recovering, signOut, refresh, finishRecovery }
  }, [session, check, recovering, signOut, refresh, finishRecovery])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
