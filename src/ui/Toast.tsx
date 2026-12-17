import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { ToastContext } from './toast-context'

interface Item {
  id: number
  tone: 'success' | 'error'
  message: string
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const counter = useRef(0)
  const dismiss = useCallback((id: number) => setItems((current) => current.filter((item) => item.id !== id)), [])
  const push = useCallback(
    (tone: Item['tone'], message: string) => {
      const id = ++counter.current
      setItems((current) => [...current.slice(-3), { id, tone, message }])
      window.setTimeout(() => dismiss(id), tone === 'error' ? 8000 : 4500)
    },
    [dismiss],
  )
  const value = useMemo(() => ({ success: (message: string) => push('success', message), error: (message: string) => push('error', message) }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className="toast" data-tone={item.tone} role={item.tone === 'error' ? 'alert' : 'status'}>
            <Icon name={item.tone === 'error' ? 'alert' : 'check'} />
            <p>{item.message}</p>
            <button type="button" className="icon-button" onClick={() => dismiss(item.id)} aria-label="Dismiss notification">
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
