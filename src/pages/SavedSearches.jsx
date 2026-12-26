import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Play, RotateCw, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useSavedSearches } from '../hooks/useSavedSearches'
import { searchJobs } from '../services/jobService'
import { savedSearchHref } from '../services/userDataService'
import { findNewJobs, nextSeenJobIds } from '../utils/savedSearchAlerts'

const TYPE_LABELS = { FULLTIME: 'Full-time', PARTTIME: 'Part-time', CONTRACTOR: 'Contract', INTERN: 'Internship' }
const DATE_LABELS = { today: 'Today', '3days': 'Past 3 days', week: 'Past week', month: 'Past month' }

function getSearchHref(searchData) {
  try { return savedSearchHref(searchData) } catch { return null }
}

export default function SavedSearches() {
  const { items, loading, error, remove, update, reload, configured, user } = useSavedSearches()
  const [removingId, setRemovingId] = useState(null)
  const [checkingId, setCheckingId] = useState(null)
  const [checkResults, setCheckResults] = useState({})

  const handleCheck = async item => {
    setCheckingId(item.id)
    try {
      const search = item.search_data || {}
      const response = await searchJobs({
        query: search.query,
        location: search.location,
        employment_type: search.employment_type,
        date_posted: search.date_posted,
        remote: search.remote,
      })
      if (response.fallback) throw new Error('The provider is rate-limited. Demo listings were not counted as new jobs.')
      const jobs = Array.isArray(response.data?.jobs) ? response.data.jobs : Array.isArray(response.data) ? response.data : []
      const hasBaseline = Boolean(item.last_checked_at)
      const newJobs = findNewJobs(jobs, item.seen_job_ids || [], hasBaseline)
      const checkedAt = new Date().toISOString()
      await update(item.id, { seen_job_ids: nextSeenJobIds(jobs, item.seen_job_ids || []), last_checked_at: checkedAt })
      setCheckResults(current => ({ ...current, [item.id]: { jobs: newJobs, firstCheck: !hasBaseline } }))
      if (!hasBaseline) toast.success('Baseline saved. Check again later to spot new listings.')
      else toast.success(newJobs.length ? `${newJobs.length} new ${newJobs.length === 1 ? 'role' : 'roles'} found.` : 'No new roles found.')
    } catch (checkError) {
      toast.error(checkError.message || 'Could not check this search right now.')
    } finally {
      setCheckingId(null)
    }
  }

  const handleRemove = async id => {
    setRemovingId(id)
    try {
      await remove(id)
      toast.success('Saved search removed.')
    } catch (removeError) {
      toast.error(removeError.message || 'Could not remove this saved search.')
    } finally {
      setRemovingId(null)
    }
  }

  if (loading) return <div role="status" className="page-shell workspace-page"><div className="state-panel state-loading"><div className="state-spinner" /><span>Loading saved searches…</span></div></div>

  if (!configured || !user) {
    return <section className="page-shell workspace-page">
      <div className="state-panel mx-auto max-w-xl">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><Bookmark size={19} aria-hidden="true" /></span>
        <p className="eyebrow mt-5">Your workspace</p>
        <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white">Saved searches</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">{configured ? 'Sign in to save searches and check them for new listings.' : 'Account storage is not connected, so saved searches are unavailable.'}</p>
        {configured && <Link to="/account" className="button-primary mt-6">Sign in to continue</Link>}
      </div>
    </section>
  }

  return <section className="page-shell workspace-page">
    <header className="page-heading">
      <div>
        <p className="eyebrow"><Bookmark size={13} aria-hidden="true" /> Keep your criteria</p>
        <h1 className="display-heading">Saved searches</h1>
        <p className="page-lede">Re-run your criteria or manually check for listings you haven’t seen before.</p>
      </div>
      <span className="heading-count">{items.length} saved {items.length === 1 ? 'search' : 'searches'}</span>
    </header>

    {error && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{error}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}

    {!error && items.length === 0 ? <div className="state-panel">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><Bookmark size={20} aria-hidden="true" /></span>
      <h2 className="mt-4 font-display text-2xl text-gray-950 dark:text-white">No searches saved yet.</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Search for a role, choose filters, and select “Save this search”.</p>
      <Link to="/jobs" className="button-primary mt-5">Start a search</Link>
    </div> : !error ? <ul className="space-y-3">
      {items.map(item => {
        const search = item.search_data || {}
        const href = getSearchHref(search)
        const details = [TYPE_LABELS[search.employment_type], DATE_LABELS[search.date_posted], search.remote && 'Remote only'].filter(Boolean)
        const result = checkResults[item.id]
        return <li key={item.id} className="saved-search-row">
          <div className="saved-search-row-icon"><Bookmark size={17} aria-hidden="true" /></div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-semibold text-gray-950 dark:text-gray-100">{item.name || search.query || 'Saved search'}</h2>
            <p className="mt-1 truncate text-sm text-gray-600 dark:text-gray-400">{[search.query, search.location].filter(Boolean).join(' · ') || 'Search terms unavailable'}</p>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">{details.length ? details.join(' · ') : 'No additional filters'}</p>
            {item.last_checked_at && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Last checked {new Date(item.last_checked_at).toLocaleString()}</p>}
            {result && <div className="saved-search-check-result" role="status">
              {result.firstCheck ? <p>Baseline saved. Run another check later to identify new listings.</p> : result.jobs.length ? <>
                <p>{result.jobs.length} new listing{result.jobs.length === 1 ? '' : 's'} since your last check:</p>
                <ul>{result.jobs.slice(0, 5).map(job => <li key={job.job_id}><Link to={`/jobs/${encodeURIComponent(job.job_id)}`}>{job.job_title || 'Untitled role'} · {job.employer_name || 'Company not listed'}</Link></li>)}</ul>
                {result.jobs.length > 5 && <p>And {result.jobs.length - 5} more.</p>}
              </> : <p>No new listings were found at the last check.</p>}
            </div>}
          </div>
          <div className="saved-search-actions">
            {href ? <Link to={href} className="button-primary min-h-10 px-3.5 text-xs sm:text-sm"><Play size={14} aria-hidden="true" />Run search</Link> : <span role="status" className="text-xs text-amber-800 dark:text-amber-200">Saved filters are invalid</span>}
            <button type="button" disabled={checkingId === item.id || !href} onClick={() => handleCheck(item)} className="button-secondary min-h-10 px-3.5 text-xs sm:text-sm"><Search size={14} aria-hidden="true" />{checkingId === item.id ? 'Checking…' : 'Check for new'}</button>
            <button type="button" disabled={removingId === item.id} onClick={() => handleRemove(item.id)} aria-label={`Remove ${item.name || 'saved search'}`} className="grid h-10 w-10 place-items-center rounded-xl border border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-700 disabled:opacity-50 dark:border-gray-700 dark:hover:border-red-900 dark:hover:text-red-300"><Trash2 size={15} aria-hidden="true" /></button>
          </div>
        </li>
      })}
    </ul> : null}
  </section>
}
