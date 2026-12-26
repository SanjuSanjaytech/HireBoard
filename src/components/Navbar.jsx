import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowUpRight, Bookmark, Building2, ChevronDown, Compass,
  ListChecks, LockKeyhole, LogOut, Menu, Moon, Search, Settings2, Sun, UserRound, X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useTheme } from '../hooks/useTheme'
import { useSaved } from '../hooks/useSaved'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import ProfileAvatar from './ProfileAvatar'
import BrandMark from './BrandMark'

const links = [
  { to: '/', label: 'Overview', Icon: Compass, exact: true },
  { to: '/jobs', label: 'Discover', Icon: Search },
  { to: '/applications', label: 'My journey', Icon: ListChecks, authRequired: true },
  { to: '/saved', label: 'Shortlist', Icon: Bookmark, badge: true },
  { to: '/saved-searches', label: 'Saved searches', Icon: Settings2, authRequired: true },
  { to: '/companies', label: 'Companies', Icon: Building2, authRequired: true },
]

function isActive(pathname, link) {
  if (link.exact) return pathname === link.to
  return pathname === link.to || pathname.startsWith(`${link.to}/`)
}

function Brand() {
  return <Link to="/" className="career-brand" aria-label="HireBoard overview">
    <BrandMark className="career-brand-mark" />
    <span><span className="career-brand-name">hireboard</span><span className="career-brand-caption">CAREER STUDIO</span></span>
  </Link>
}

export default function Navbar() {
  const { dark, toggle } = useTheme()
  const { saved } = useSaved()
  const { user, loading: authLoading, signOut } = useAuth()
  const { profile } = useProfile()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const accountMenuRef = useRef(null)
  const accountTriggerRef = useRef(null)
  const name = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || (user ? 'Your account' : authLoading ? 'Checking account' : 'Guest workspace')
  const date = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  const AppearanceIcon = dark ? Sun : Moon

  useEffect(() => {
    setOpen(false)
    setAccountOpen(false)
  }, [pathname])
  useEffect(() => {
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return
      setOpen(false)
      setAccountOpen(current => {
        if (current) accountTriggerRef.current?.focus()
        return false
      })
    }
    const closeOnOutsidePointer = event => {
      if (!accountMenuRef.current?.contains(event.target)) setAccountOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
    }
  }, [])

  const handleSignOut = async () => {
    if (!user || signingOut) return
    if (!window.confirm('Sign out of HireBoard? Any unsaved profile changes will be lost.')) return
    setSigningOut(true)
    try {
      await signOut()
      setAccountOpen(false)
      toast.success('You are signed out.')
    } catch (error) {
      toast.error(error.message || 'Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  const renderLink = (link, mobile = false) => {
    const active = isActive(pathname, link)
    const Icon = link.Icon
    return <Link key={link.to} to={link.to} aria-current={active ? 'page' : undefined}
      aria-label={`${link.label}${link.authRequired && !user && !authLoading ? ', sign-in required' : ''}`} title={mobile ? `${link.label}${link.authRequired && !user && !authLoading ? ' · Sign in required' : ''}` : link.authRequired && !user && !authLoading ? 'Sign in required' : undefined}
      className={`career-rail-link${active ? ' active' : ''}${mobile ? ' compact' : ''}`}>
      <Icon className="icon" size={17} strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" />
      <span className="career-nav-word">{link.label}</span>
      {link.authRequired && !user && !authLoading && <LockKeyhole className="career-nav-lock" size={12} aria-hidden="true" />}
      {link.badge && saved.length > 0 && <span className="career-nav-badge">{saved.length > 99 ? '99+' : saved.length}</span>}
    </Link>
  }

  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <aside className="career-rail" aria-label="HireBoard workspace">
      <Brand />
      <p className="career-rail-label">Workspace</p>
      <nav className="career-rail-nav" aria-label="Primary navigation">
        {links.map(link => renderLink(link))}
      </nav>
      <div className="career-rail-spacer" />
      <div className="career-rail-bottom">
        <button type="button" onClick={toggle} className="career-theme-button" aria-label={`Switch to ${dark ? 'light' : 'dark'} appearance`}>
          {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          <span>{dark ? 'Light appearance' : 'Dark appearance'}</span>
        </button>
        <div className="career-rail-divider" />
        <Link to="/account" className={`career-user-link${isActive(pathname, { to: '/account' }) ? ' active' : ''}`} aria-label={user ? `Career profile for ${name}` : 'Sign in or create a HireBoard account'}>
          {user ? <ProfileAvatar src={profile?.avatar_url} name={name} className="career-user-avatar" /> : <span className="career-user-guest-icon"><UserRound size={16} aria-hidden="true" /></span>}
          <span className="career-user-copy"><strong>{user ? name : authLoading ? 'Checking account' : 'Guest workspace'}</strong><small>{user ? 'Career profile' : authLoading ? 'Checking sign-in status' : 'Sign in to unlock private tools'}</small></span>
          <ArrowUpRight size={14} className="career-user-arrow" aria-hidden="true" />
        </Link>
      </div>
      <button type="button" aria-label={open ? 'Close more workspace pages' : 'Open more workspace pages'} aria-expanded={open} aria-controls="career-mobile-menu" onClick={() => setOpen(value => !value)} className="career-more-button">
        {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}<span>More</span>
      </button>
      {open && <nav id="career-mobile-menu" aria-label="More workspace pages" className="career-mobile-menu">
        {links.slice(4).map(link => renderLink(link, true))}
        <Link to="/account" className="career-rail-link compact"><UserRound size={17} aria-hidden="true" /><span>{user ? 'Career profile' : 'Sign in'}</span></Link>
        <button type="button" onClick={toggle} className="career-rail-link compact"><AppearanceIcon size={17} aria-hidden="true" /><span>{dark ? 'Light appearance' : 'Dark appearance'}</span></button>
      </nav>}
    </aside>
    <header className="career-topline">
      <div className="career-date-label">{date}<span aria-hidden="true"> · </span><span>Your workspace</span></div>
      <div className="career-topline-actions">
        <div className="career-account-menu" ref={accountMenuRef}>
          <button ref={accountTriggerRef} type="button" className="career-account-trigger" aria-label={accountOpen ? 'Close account options' : `Open account options for ${name}`} aria-expanded={accountOpen} aria-controls="career-account-options" onClick={() => setAccountOpen(value => !value)}>
            {user ? <ProfileAvatar src={profile?.avatar_url} name={name} className="career-account-avatar" label={`${name} profile photo`} /> : <span className="career-account-guest-avatar"><UserRound size={15} aria-hidden="true" /></span>}
            <span className="career-account-trigger-name">{user ? name : authLoading ? 'Checking' : 'Sign in'}</span>
            <ChevronDown size={14} aria-hidden="true" className={accountOpen ? 'is-open' : ''} />
          </button>
          {accountOpen && <div id="career-account-options" className="career-account-popover" aria-label="Account options">
            <div className="career-account-popover-heading"><strong>{user ? name : authLoading ? 'Checking account' : 'Your HireBoard account'}</strong><span>{user?.email || (authLoading ? 'Checking your sign-in status.' : 'Sign in for your private job-search tools.')}</span></div>
            {!authLoading && <Link to="/account" className="career-account-option" onClick={() => setAccountOpen(false)}><UserRound size={15} aria-hidden="true" /><span>{user ? 'Career profile' : 'Sign in or create account'}</span><ArrowUpRight size={13} aria-hidden="true" /></Link>}
            {user && <button type="button" className="career-account-option career-account-signout" disabled={signingOut} onClick={handleSignOut}><LogOut size={15} aria-hidden="true" /><span>{signingOut ? 'Signing out…' : 'Sign out'}</span></button>}
          </div>}
        </div>
        <button type="button" onClick={toggle} className="career-top-theme" aria-label={`Switch to ${dark ? 'light' : 'dark'} appearance`}>
          {dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
        </button>
      </div>
    </header>
  </>
}
