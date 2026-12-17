import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { AdminProfile } from '../lib/types'

export type AuthStatus = 'loading' | 'signed-out' | 'unauthorised' | 'admin' | 'error'

export interface AuthState {
  status: AuthStatus
  session: Session | null
  admin: AdminProfile | null
  recovering: boolean
  signOut: (scope?: 'local' | 'global' | 'others') => Promise<void>
  refresh: () => void
  finishRecovery: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
