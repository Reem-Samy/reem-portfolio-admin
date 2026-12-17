export interface Preferences {
  projectView: 'table' | 'grid'
  pageSize: number
  reduceMotion: boolean
  collapsed: boolean
}

const KEY = 'reem-admin-preferences'
const defaults: Preferences = { projectView: 'table', pageSize: 10, reduceMotion: false, collapsed: false }

export function readPreferences(): Preferences {
  try {
    return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Preferences>) }
  } catch {
    return defaults
  }
}

export function savePreferences(change: Partial<Preferences>) {
  const next = { ...readPreferences(), ...change }
  localStorage.setItem(KEY, JSON.stringify(next))
  document.documentElement.dataset.motion = next.reduceMotion ? 'reduced' : ''
  return next
}
