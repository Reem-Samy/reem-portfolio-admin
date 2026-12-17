import { createContext, useContext } from 'react'

export interface Notify {
  success: (message: string) => void
  error: (message: string) => void
}

export const ToastContext = createContext<Notify | null>(null)

export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast must be used inside ToastProvider')
  return value
}
