import { useCallback, useEffect, useState } from 'react'
import { describeError } from './api'

export function useLoad<T>(loader: () => Promise<T>, key: string = '') {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key })

  useEffect(() => {
    let active = true
    loader().then(
      (data) => {
        if (active) setState({ key, data })
      },
      (error: unknown) => {
        if (active) setState({ key, error: describeError(error) })
      },
    )
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  const current = state.key === key ? state : { key }
  return { data: current.data, error: current.error, loading: !current.data && !current.error, reload }
}
