import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Play, RotateCw, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useSavedSearches } from '../hooks/useSavedSearches'
import { savedSearchHref } from '../services/userDataService'

const TYPE_LABELS = { FULLTIME: 'Full-time', PARTTIME: 'Part-time', CONTRACTOR: 'Contract', INTERN: 'Internship' }
const DATE_LABELS = { today: 'Today', '3days': 'Past 3 days', week: 'Past week', month: 'Past month' }

function getSearchHref(searchData) {
  try {
    return savedSearchHref(searchData)
  } catch {
    return null
  }
}

export default function SavedSearches() {
  const { items, loading, error, remove, reload, configured, user } = useSavedSearches()
  const [removingId, setRemovingId] = useState(null)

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

  if (loading) return <div role="status" className="page-shell py-20 text-center text-sm text-gray-500">Loading saved searches…</div>

  if (!configured || !user) {
    return (
      <section className="page-shell max-w-3xl py-12 sm:py-20">
        <div className="surface mx-auto max-w-xl p-7 text-center sm:p-10">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><Bookmark size={19} aria-hidden="true" /></span>
          <p className="eyebrow mt-5">Your workspace</p>
          <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white">Saved searches</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">{configured ? 'Sign in to save a search and return to its filters later.' : 'Account storage is not connected, so saved searches are unavailable.'}</p>
          {configured && <Link to="/account" className="button-primary mt-6">Sign in to continue</Link>}
        </div>
      </section>
    )
  }

  return (
    <section className="page-shell max-w-5xl py-7 sm:py-10">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Your workspace</p>
          <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white sm:text-4xl">Saved searches</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Pick up a search with the same keywords and filters.</p>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{items.length} saved {items.length === 1 ? 'search' : 'searches'}</p>
      </div>

      {error && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{error}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}

      {!error && items.length === 0 ? (
        <div className="surface px-6 py-12 text-center sm:px-10">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><Bookmark size={20} aria-hidden="true" /></span>
          <h2 className="mt-4 font-display text-2xl text-gray-950 dark:text-white">No searches saved yet.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Search for a role, choose the filters you want, then select “Save this search”.</p>
          <Link to="/jobs" className="button-primary mt-5">Start a search</Link>
        </div>
      ) : !error ? (
        <ul className="space-y-3">
          {items.map(item => {
            const search = item.search_data || {}
            const href = getSearchHref(search)
            const details = [TYPE_LABELS[search.employment_type], DATE_LABELS[search.date_posted], search.remote && 'Remote only'].filter(Boolean)
            return (
              <li key={item.id} className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold text-gray-950 dark:text-gray-100">{item.name || search.query || 'Saved search'}</h2>
                  <p className="mt-1 truncate text-sm text-gray-600 dark:text-gray-400">{[search.query, search.location].filter(Boolean).join(' · ') || 'Search terms unavailable'}</p>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">{details.length ? details.join(' · ') : 'No additional filters'}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {href ? <Link to={href} className="button-primary min-h-10 px-3.5 text-xs sm:text-sm"><Play size={14} aria-hidden="true" />Run search</Link> : <span role="status" className="text-xs text-amber-800 dark:text-amber-200">Saved filters are invalid</span>}
                  <button type="button" disabled={removingId === item.id} onClick={() => handleRemove(item.id)} aria-label={`Remove ${item.name || 'saved search'}`} className="grid h-10 w-10 place-items-center rounded-xl border border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-700 disabled:opacity-50 dark:border-gray-700 dark:hover:border-red-900 dark:hover:text-red-300"><Trash2 size={15} aria-hidden="true" /></button>
                </div>
              </li>
            )
          })}
        </ul>
      ) : null}
    </section>
  )
}
