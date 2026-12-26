import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowRight, Bookmark, BriefcaseBusiness, Check, LockKeyhole, MapPin, Search, Settings2,
} from 'lucide-react'
import SearchBar from '../components/SearchBar'
import { useApplications } from '../hooks/useApplications'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { useSaved } from '../hooks/useSaved'
import { useSavedSearches } from '../hooks/useSavedSearches'
import { formatEmploymentType, formatSalary } from '../utils/helpers'

function dateLabel(value) {
  if (!value) return ''
  const date = new Date(`${value}T12:00:00`)
  if (!Number.isFinite(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

function locationLabel(job) {
  return [job.job_city, job.job_state, job.job_country].filter(Boolean).join(', ') || 'Location not listed'
}

function RoleRow({ job, onRemove }) {
  const salary = formatSalary(job.job_min_salary, job.job_max_salary, job.job_salary_currency, job.job_salary_period)
  return <article className="studio-role-row">
    <span className="studio-role-mark" aria-hidden="true"><BriefcaseBusiness size={18} strokeWidth={1.7} /></span>
    <div className="studio-role-main">
      <p className="studio-role-company">{job.employer_name || 'Company not listed'}</p>
      <Link className="studio-role-title" to={`/jobs/${encodeURIComponent(job.job_id)}`}>{job.job_title || 'Untitled role'}</Link>
      <div className="studio-role-meta"><span><MapPin size={13} aria-hidden="true" />{locationLabel(job)}</span>{job.job_employment_type && <span>{formatEmploymentType(job.job_employment_type)}</span>}{salary && <span>{salary}</span>}</div>
    </div>
    <button type="button" onClick={() => onRemove(job)} className="studio-role-save" aria-label={`Remove ${job.job_title || 'role'} from your shortlist`} title="Remove from shortlist"><Bookmark size={15} fill="currentColor" aria-hidden="true" /></button>
  </article>
}

function JourneyStep({ to, number, label, detail, complete, current }) {
  return <Link to={to} className={`studio-journey-step${complete ? ' is-complete' : ''}${current ? ' is-current' : ''}`}>
    <span className="studio-journey-number">{complete ? <Check size={14} aria-hidden="true" /> : number}</span>
    <span className="studio-journey-copy"><strong>{label}</strong><small>{detail}</small></span>
    <ArrowRight className="studio-journey-arrow" size={14} aria-hidden="true" />
  </Link>
}

export default function Landing() {
  const { user, loading: authLoading, configured } = useAuth()
  const { profile, loading: profileLoading, error: profileError, reload: reloadProfile } = useProfile()
  const { saved, loading: savedLoading, error: savedError, reload: reloadSaved, toggle } = useSaved()
  const { items: applications, loading: applicationsLoading, error: applicationsError, reload: reloadApplications } = useApplications()
  const { items: searches, loading: searchesLoading, error: searchesError, reload: reloadSearches } = useSavedSearches()
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || user?.user_metadata?.full_name?.trim().split(/\s+/)[0] || user?.email?.split('@')[0]
  const nextStep = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    return applications.flatMap(application => [
      application.interview_at && { date: application.interview_at, kind: 'Interview', application },
      application.follow_up_at && { date: application.follow_up_at, kind: 'Follow-up', application },
    ]).filter(item => item && item.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] || null
  }, [applications])

  const profileReady = Boolean(profile?.headline || profile?.target_roles?.length || profile?.skills?.length)
  const underway = applications.filter(item => ['applied', 'interviewing'].includes(item.status)).length
  const anyError = profileError || savedError || applicationsError || searchesError
  const today = new Date().toISOString().slice(0, 10)
  const upcomingCount = applications.filter(item => [item.interview_at, item.follow_up_at].some(date => date && date >= today)).length
  const thisWeek = nextStep && new Date(`${nextStep.date}T12:00:00`).getTime() - Date.now() < 7 * 86400000
  const nextTitle = nextStep?.application?.job_data?.job_title || ''
  const nextCompany = nextStep?.application?.job_data?.employer_name || ''

  const removeSaved = async job => {
    try {
      await toggle(job)
      toast.success('Removed from your shortlist.')
    } catch (error) {
      toast.error(error.message || 'This role could not be removed.')
    }
  }

  const retryWorkspace = () => {
    if (profileError) reloadProfile()
    if (savedError) reloadSaved()
    if (applicationsError) reloadApplications()
    if (searchesError) reloadSearches()
  }

  return <section className="page-shell workspace-page studio-page">
    <header className="studio-hero">
      <div>
        <p className="eyebrow"><span className="studio-eyebrow-dot" aria-hidden="true" /> Your career, in motion</p>
        <h1>Make room for a <em>better move.</em></h1>
        <p className="studio-hero-copy">A thoughtful place to explore what’s next, build your shortlist, and keep the conversations that matter moving.</p>
      </div>
      <Link to="/saved" className="studio-week-card" aria-label={`Open your shortlist, ${saved.length} saved ${saved.length === 1 ? 'role' : 'roles'}`}>
        <span className="studio-week-small">Your shortlist at a glance</span>
        <span className="studio-week-number">{savedLoading ? '—' : saved.length}</span>
        <span className="studio-week-desc">{saved.length ? `${saved.length} ${saved.length === 1 ? 'role is' : 'roles are'} ready for another look.` : 'Save a role that feels worth returning to.'}</span>
        <span className="studio-week-arrow"><ArrowRight size={16} aria-hidden="true" /></span>
      </Link>
    </header>

    <section className="studio-search-wrap" aria-label="Search jobs">
      <span className="studio-search-symbol" aria-hidden="true"><Search size={17} /></span>
      <SearchBar variant="studio" initialQuery={profile?.target_roles?.[0] || profile?.headline || ''} initialLocation={profile?.location || ''} />
      <p>Search by role, skill, company, or place. Listings may change at their original source.</p>
    </section>

    {!authLoading && !user && <section className="studio-guest-intro" aria-labelledby="studio-guest-title">
      <div className="studio-guest-story">
        <p className="studio-guest-kicker">New to HireBoard?</p>
        <h2 id="studio-guest-title">Your job search, in one calmer workspace.</h2>
        <p>Find listings, keep promising roles close, and organize the next steps when you’re ready. You can browse and save jobs here without signing in.</p>
        <div className="studio-guest-flow" aria-label="How HireBoard works">
          <div><span><Search size={14} aria-hidden="true" /></span><strong>Discover</strong><small>Search roles and places</small></div>
          <div><span><Bookmark size={14} aria-hidden="true" /></span><strong>Shortlist</strong><small>Save roles to revisit</small></div>
          <div><span><LockKeyhole size={14} aria-hidden="true" /></span><strong>Organize</strong><small>Account-only tools</small></div>
        </div>
      </div>
      <aside className="studio-guest-join">
        <p className="studio-guest-kicker">Optional account</p>
        <h3>Keep your search with you.</h3>
        <p>An account unlocks cloud-saved jobs, saved searches, a private application tracker, company watchlists, and your career profile.</p>
        <div className="studio-guest-actions">
          <Link to={configured ? '/account?mode=signup' : '/account'} className="studio-guest-primary">{configured ? 'Create an account' : 'Account setup'} <ArrowRight size={14} aria-hidden="true" /></Link>
          <Link to="/jobs" className="studio-guest-secondary">Keep browsing</Link>
        </div>
        <small>Guest bookmarks stay in this browser and aren’t automatically copied into a new account.</small>
      </aside>
    </section>}

    <section className="studio-journey-section" aria-labelledby="studio-journey-title">
      <div className="studio-section-head"><div><p className="studio-section-eyebrow">Your search, made manageable</p><h2 id="studio-journey-title">A little progress adds up.</h2></div><Link to="/account" className="studio-small-action">View your profile <ArrowRight size={13} aria-hidden="true" /></Link></div>
      <div className="studio-journey">
        <JourneyStep to="/account" number="01" label="Get clear" detail={profileReady ? 'Preferences set' : 'Add your direction'} complete={profileReady} current={!profileReady} />
        <JourneyStep to="/jobs" number="02" label="Find your fit" detail={savedLoading ? 'Loading shortlist' : `${saved.length} ${saved.length === 1 ? 'role' : 'roles'} saved`} complete={saved.length > 0} current={profileReady && saved.length === 0} />
        <JourneyStep to="/applications" number="03" label="Start a dialogue" detail={applicationsLoading ? 'Loading tracker' : `${underway} ${underway === 1 ? 'conversation' : 'conversations'}`} complete={underway > 0} current={saved.length > 0 && underway === 0} />
        <JourneyStep to="/applications" number="04" label="Make your move" detail={nextStep ? `${nextStep.kind} ${dateLabel(nextStep.date)}` : 'Plan a next step'} complete={Boolean(nextStep)} current={underway > 0 && !nextStep} />
      </div>
    </section>

    {anyError && <div className="studio-inline-notice" role="alert"><span>Some workspace details could not be loaded.</span><button type="button" onClick={retryWorkspace}>Try again</button></div>}

    <div className="studio-work-grid">
      <section className="studio-panel studio-opportunities-panel" aria-labelledby="studio-opportunities-title">
        <div className="studio-panel-heading"><div><p className="studio-overline">The shape of your search</p><h2 id="studio-opportunities-title">Your opportunities</h2><p className="studio-panel-note">A quick read on what’s active right now.</p></div><Link to="/applications" className="studio-small-action">Open tracker <ArrowRight size={13} aria-hidden="true" /></Link></div>
        <div className="studio-pipeline">
          <Link to="/saved" className="studio-pipeline-cell"><span className="studio-pipeline-top"><strong>{savedLoading ? '—' : saved.length}</strong><i aria-hidden="true" /></span><span className="studio-pipeline-name">On your radar</span><span className="studio-pipeline-detail">Shortlisted roles</span></Link>
          <Link to="/applications" className="studio-pipeline-cell"><span className="studio-pipeline-top"><strong>{applicationsLoading ? '—' : underway}</strong><i className="is-blue" aria-hidden="true" /></span><span className="studio-pipeline-name">In conversation</span><span className="studio-pipeline-detail">Applied or interviewing</span></Link>
          <Link to="/applications" className="studio-pipeline-cell"><span className="studio-pipeline-top"><strong>{applicationsLoading ? '—' : upcomingCount}</strong><i className="is-coral" aria-hidden="true" /></span><span className="studio-pipeline-name">Coming up</span><span className="studio-pipeline-detail">With an upcoming date</span></Link>
        </div>
      </section>

      <section className="studio-next-move" aria-labelledby="studio-next-title">
        <div className="studio-next-top"><span>Your next move</span>{nextStep && <span className="studio-next-date">{dateLabel(nextStep.date)}</span>}</div>
        <h2 id="studio-next-title">{nextStep ? `${nextStep.kind === 'Interview' ? 'Get ready to meet' : 'Follow up with'} ${nextCompany || 'the team'}.` : 'Keep your next step close.'}</h2>
        <p>{nextStep ? `${nextTitle}${nextCompany ? ` · ${nextCompany}` : ''}` : applications.length ? 'Add an interview or follow-up date to an application and it will show up here.' : 'When you start tracking a role, this space can keep a real follow-up or interview date in view.'}</p>
        <div className="studio-next-bottom"><Link to={applications.length ? '/applications' : '/jobs'}>{applications.length ? 'Open your tracker' : 'Explore roles'} <ArrowRight size={13} aria-hidden="true" /></Link>{thisWeek && <span>Scheduled this week</span>}</div>
      </section>
    </div>

    <section className="studio-roles-section" aria-labelledby="studio-roles-title">
      <div className="studio-section-head"><div><p className="studio-section-eyebrow">Your shortlist</p><h2 id="studio-roles-title">Roles to come back to.</h2></div><Link to="/saved" className="studio-small-action">{saved.length ? `See all ${saved.length} saved` : 'Open shortlist'} <ArrowRight size={13} aria-hidden="true" /></Link></div>
      <div className="studio-roles-area">
        <section className="studio-panel studio-roles-panel" aria-label="Saved roles">
          <div className="studio-panel-heading"><div><p className="studio-overline">A few worth another look</p><h2>On your shortlist</h2></div><span className="studio-panel-meta">{savedLoading ? 'Updating…' : `${saved.length} saved`}</span></div>
          {savedLoading ? <div className="studio-loading-list" role="status"><span /><span /><span /></div> : saved.length ? <div className="studio-role-list">{saved.slice(0, 4).map(job => <RoleRow key={job.job_id} job={job} onRemove={removeSaved} />)}</div> : <div className="studio-empty-inline"><span className="studio-empty-icon"><Bookmark size={17} aria-hidden="true" /></span><div><strong>Your shortlist is open.</strong><p>Save a role while browsing and it will be waiting here.</p></div><Link to="/jobs" aria-label="Explore jobs"><ArrowRight size={16} aria-hidden="true" /></Link></div>}
        </section>

        <aside className="studio-market-panel" aria-labelledby="studio-market-title">
          <div className="studio-market-head"><p>Your search focus</p><span><Settings2 size={15} aria-hidden="true" /></span></div>
          <h2 id="studio-market-title">Keep your direction in view.</h2>
          <p className="studio-market-copy">{profileReady ? 'These are the details you have added to your career profile.' : 'Add a few preferences to make it easier to pick up where you left off.'}</p>
          <div className="studio-market-rule" />
          {profileLoading ? <p className="studio-market-copy" role="status">Loading your preferences…</p> : profileReady ? <div className="studio-profile-facts">
            {profile?.target_roles?.length > 0 && <div><span>Target roles</span><strong>{profile.target_roles.slice(0, 2).join(' · ')}</strong></div>}
            {profile?.location && <div><span>Location</span><strong>{profile.location}</strong></div>}
            {profile?.preferences?.employment_type && <div><span>Employment</span><strong>{formatEmploymentType(profile.preferences.employment_type)}</strong></div>}
            {profile?.preferences?.remote && <div><span>Work style</span><strong>Remote</strong></div>}
          </div> : <Link to="/account" className="studio-profile-cta">Set up your career profile <ArrowRight size={13} aria-hidden="true" /></Link>}
          {profile?.skills?.length > 0 && <div className="studio-skill-tags">{profile.skills.slice(0, 4).map(skill => <span key={skill}>{skill}</span>)}</div>}
          <div className="studio-market-bottom"><span>{searchesLoading ? 'Loading saved searches…' : `${searches.length} saved ${searches.length === 1 ? 'search' : 'searches'}`}</span><Link to="/saved-searches">{searches.length ? 'Return to a search' : 'Save a search'} <ArrowRight size={12} aria-hidden="true" /></Link></div>
        </aside>
      </div>
    </section>

    <footer className="studio-footer-note"><span>{firstName ? `Made for your next move, ${firstName}.` : 'Take the search at your own pace.'}</span><span>Job listings are supplied by the original source and may change.</span></footer>
  </section>
}
