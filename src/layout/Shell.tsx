import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigation } from 'react-router'
import { useAuth } from '../auth/context'
import { NAV_GROUPS, NAV_ITEMS } from '../app/nav'
import { env } from '../config/env'
import { describeError } from '../lib/api'
import { initials } from '../lib/format'
import { readPreferences, savePreferences } from '../lib/preferences'
import { supabase } from '../lib/supabase'
import { Asterisk, Logo } from '../ui/Brand'
import { IconButton } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { useToast } from '../ui/toast-context'
import { UnreadContext } from './unread'

export function Shell() {
  const { admin, session, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const navigation = useNavigation()
  const notify = useToast()
  const [collapsed, setCollapsed] = useState(() => readPreferences().collapsed)
  const [openOn, setOpenOn] = useState<string | null>(null)
  const [menuOn, setMenuOn] = useState<string | null>(null)
  const [unread, setUnread] = useState(0)
  const menu = useRef<HTMLDivElement>(null)
  const mobileOpen = openOn === location.pathname
  const menuOpen = menuOn === location.pathname
  const current = NAV_ITEMS.filter((item) => item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)).at(-1)

  const refreshUnread = useCallback(() => {
    void supabase
      .from('contact_messages')
      .select('message_id', { count: 'exact', head: true })
      .eq('status', 'Unread')
      .then(({ count }) => setUnread(count ?? 0))
  }, [])

  useEffect(() => {
    refreshUnread()
    const timer = window.setInterval(refreshUnread, 60000)
    return () => window.clearInterval(timer)
  }, [refreshUnread, location.pathname])

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = `${current?.label ?? 'Dashboard'} — REEM Admin`
  }, [location.pathname, current?.label])

  useEffect(() => {
    if (!menuOpen && !mobileOpen) return
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return
      if (event instanceof MouseEvent && menu.current?.contains(event.target as Node)) return
      setMenuOn(null)
      if (event instanceof KeyboardEvent) setOpenOn(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('mousedown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('mousedown', close)
    }
  }, [menuOpen, mobileOpen])

  const unreadValue = useMemo(() => ({ unread, refreshUnread }), [unread, refreshUnread])
  const name = admin?.full_name ?? 'Administrator'

  const leave = async () => {
    try {
      await signOut()
      void navigate('/login', { replace: true })
    } catch (error) {
      notify.error(describeError(error))
    }
  }

  return (
    <UnreadContext.Provider value={unreadValue}>
      <div className="shell" data-collapsed={collapsed || undefined} data-open={mobileOpen || undefined}>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <aside className="sidebar">
          <Link to="/" className="sidebar-brand" aria-label="REEM Admin overview">
            <Logo className="sidebar-logo" />
            <Asterisk className="sidebar-mark" />
          </Link>
          <nav aria-label="Dashboard">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="nav-group">
                <p className="nav-title">{group.title}</p>
                {group.items.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link" title={collapsed ? item.label : undefined} onClick={() => setOpenOn(null)}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                    {item.to === '/messages' && unread > 0 && <b className="nav-count">{unread}</b>}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => {
              setCollapsed(!collapsed)
              savePreferences({ collapsed: !collapsed })
            }}
            aria-pressed={collapsed}
          >
            <Icon name="collapse" />
            <span>{collapsed ? 'Expand' : 'Collapse'}</span>
          </button>
        </aside>
        {mobileOpen && <button type="button" className="scrim" aria-label="Close navigation" onClick={() => setOpenOn(null)} />}
        <div className="workspace">
          <header className="topbar">
            <IconButton icon={mobileOpen ? 'close' : 'menu'} label="Toggle navigation" data-menu-button onClick={() => setOpenOn(mobileOpen ? null : location.pathname)} />
            <p className="crumbs">
              <span>REEM Admin</span> / <strong>{current?.label ?? 'Page'}</strong>
            </p>
            <div className="topbar-actions">
              <a className="btn" data-variant="outline" data-size="sm" href={env.portfolioUrl} target="_blank" rel="noreferrer">
                <Icon name="external" size={15} />
                <span>View portfolio</span>
              </a>
              <Link className="icon-button bell" to="/messages" aria-label={`Messages, ${unread} unread`}>
                <Icon name="messages" />
                {unread > 0 && <b>{unread}</b>}
              </Link>
              <div className="profile-menu" ref={menu}>
                <button type="button" className="avatar-button" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOn(menuOpen ? null : location.pathname)}>
                  <span className="avatar">{initials(name)}</span>
                  <span className="avatar-name">{name}</span>
                  <Icon name="chevronDown" size={14} />
                </button>
                {menuOpen && (
                  <div className="menu" role="menu">
                    <p>
                      <strong>{name}</strong>
                      <small>{session?.user.email}</small>
                    </p>
                    <Link role="menuitem" to="/settings">
                      <Icon name="settings" size={15} /> Settings
                    </Link>
                    <Link role="menuitem" to="/profile">
                      <Icon name="profile" size={15} /> Portfolio profile
                    </Link>
                    <button role="menuitem" type="button" onClick={() => void leave()}>
                      <Icon name="logout" size={15} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
          {navigation.state === 'loading' && <div className="route-progress" aria-hidden="true" />}
          <main id="main" className="content" key={location.pathname}>
            <Outlet />
          </main>
        </div>
      </div>
    </UnreadContext.Provider>
  )
}
