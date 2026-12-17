import { createContext, useContext } from 'react'

export const UnreadContext = createContext<{ unread: number; refreshUnread: () => void }>({ unread: 0, refreshUnread: () => undefined })

export const useUnread = () => useContext(UnreadContext)
