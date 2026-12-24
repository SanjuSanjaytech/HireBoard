import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowUpRight, Bookmark, ChevronDown, CircleUserRound,
  LayoutDashboard, ListChecks, Menu, Moon, Search, Settings2, Sun, X,
} from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { useSaved } from '../hooks/useSaved'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import ProfileAvatar from './ProfileAvatar'

const links = [
  { to: '/', label: 'Overview', Icon: LayoutDashboard, exact: true },
  { to: '/jobs', label: 'Find a role', Icon: Search },
  { to: '/saved', label: 'Saved jobs', Icon: Bookmark, badge: true },
  { to: '/saved-searches', label: 'Saved searches', Icon: Settings2, accountOnly: true },
  { to: '/applications', label: 'Applications', Icon: ListChecks, accountOnly: true },
]

function isActive(pathname, link) {
  return link.exact ? pathname === link.to : pathname === link.to || pathname.startsWith(`${link.to}/`)
}

function Brand() {
  return (
    <Link to="/" className="group inline-flex items-center gap-3 rounded-xl" aria-label="HireBoard overview">
      <img src="/favicon.svg" alt="" aria-hidden="true" className="brand-mark" />
      <span>
        <span className="block text-[17px] font-extrabold leading-5 tracking-[-0.045em] text-white">hireboard</span>
        <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">Career workspace</span>
      </span>
    </Link>
  )
}

export default function Navbar() {
  const { dark, toggle } = useTheme()
  const { saved } = useSaved()
  const { user } = useAuth()
  const { profile } = useProfile()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const name = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Your account'

  useEffect(() => setOpen(false), [pathname])

  const visibleLinks = links.filter(link => !link.accountOnly || user)
  const renderLink = (link, mobile = false) => {
    const active = isActive(pathname, link)
    const Icon = link.Icon
    return (
      <Link
        key={link.to}
        to={link.to}
        aria-current={active ? 'page' : undefined}
        className={mobile
          ? `mobile-nav-item ${active ? 'mobile-nav-item-active' : ''}`
          : `workspace-nav-link ${active ? 'workspace-nav-link-active' : ''}`}
      >
        <Icon size={18} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{link.label}</span>
        {link.badge && saved.length > 0 && <span className={mobile ? 'mobile-nav-count' : 'workspace-nav-count'}>{saved.length > 99 ? '99+' : saved.length}</span>}
        {mobile && active && <span className="sr-only">Current page</span>}
      </Link>
    )
  }

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>

      <aside className="workspace-sidebar" aria-label="Workspace navigation">
        <div className="px-5 pb-7 pt-6"><Brand /></div>
        <div className="sidebar-separator" />
        <p className="sidebar-label">Workspace</p>
        <nav aria-label="Main navigation" className="space-y-1 px-3">
          {visibleLinks.map(link => renderLink(link))}
        </nav>
        {!user && <div className="sidebar-note mx-4 mt-5">
          <p className="text-xs font-semibold text-white">Your search, kept tidy.</p>
          <p className="mt-1 text-[11px] leading-4 text-slate-400">Sign in to sync searches and application notes.</p>
          <Link to="/account" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:text-white">Create your workspace <ArrowUpRight size={13} aria-hidden="true" /></Link>
        </div>}

        <div className="mt-auto px-3 pb-4 pt-8">
          <button type="button" onClick={toggle} className="workspace-nav-link w-full" aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>
            {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            <span>{dark ? 'Light appearance' : 'Dark appearance'}</span>
          </button>
          <div className="sidebar-separator my-3" />
          <Link to="/account" className={`sidebar-account ${isActive(pathname, { to: '/account' }) ? 'sidebar-account-active' : ''}`}>
            <ProfileAvatar src={profile?.avatar_url} name={name} className="h-9 w-9" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-white">{name}</span>
              <span className="mt-0.5 block truncate text-[10px] text-slate-400">{user?.email || 'Set up your profile'}</span>
            </span>
            <ChevronDown size={14} className="rotate-[-90deg] text-slate-500" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <header className="mobile-topbar">
        <Brand />
        <div className="flex items-center gap-2">
          <Link to="/account" aria-label={user ? 'Open your profile' : 'Sign in'} className="rounded-full">
            <ProfileAvatar src={profile?.avatar_url} name={name} className="h-9 w-9" />
          </Link>
          <button type="button" aria-label={open ? 'Close workspace menu' : 'Open workspace menu'} aria-expanded={open} aria-controls="mobile-workspace-menu" onClick={() => setOpen(value => !value)} className="icon-button text-white">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && <nav id="mobile-workspace-menu" aria-label="More workspace pages" className="mobile-menu">
          <p className="sidebar-label px-2 pb-2">More in your workspace</p>
          {renderLink(links[0], true)}
          {user && renderLink(links[3], true)}
          <button type="button" onClick={toggle} className="mobile-nav-item w-full text-left">
            {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            <span>{dark ? 'Light appearance' : 'Dark appearance'}</span>
          </button>
          {!user && <Link to="/account" className="mobile-nav-item"><CircleUserRound size={18} aria-hidden="true" /><span>Sign in or create an account</span></Link>}
        </nav>}
      </header>

      <nav className="mobile-bottom-nav" aria-label="Quick navigation">
        {renderLink(links[1], true)}
        {renderLink(links[2], true)}
        {user && renderLink(links[4], true)}
        {!user && renderLink({ to: '/account', label: 'Profile', Icon: CircleUserRound }, true)}
      </nav>
    </>
  )
}
