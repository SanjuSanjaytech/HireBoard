import { useEffect, useMemo, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { BookmarkPlus, SlidersHorizontal, X } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import FilterPanel from '../components/FilterPanel'
import JobCard from '../components/JobCard'
import { JobCardSkeleton } from '../components/LoadingSkeleton'
import { useJobs } from '../hooks/useJobs'
import { useAuth } from '../hooks/useAuth'
import { useSavedSearches } from '../hooks/useSavedSearches'

const EMPLOYMENT_TYPE_QUERY = {
  'full-time': 'FULLTIME', fulltime: 'FULLTIME',
  'part-time': 'PARTTIME', parttime: 'PARTTIME',
  contract: 'CONTRACTOR', contractor: 'CONTRACTOR',
  internship: 'INTERN', intern: 'INTERN',
}
const EMPLOYMENT_LABELS = { FULLTIME: 'Full-time', PARTTIME: 'Part-time', CONTRACTOR: 'Contract', INTERN: 'Internship' }
const DATE_LABELS = { today: 'Today', '3days': 'Past 3 days', week: 'Past week', month: 'Past month' }

function filtersFromParams(params) {
  const rawType = (params.get('type') || '').toLowerCase()
  const employmentType = EMPLOYMENT_TYPE_QUERY[rawType]
    || (['FULLTIME', 'PARTTIME', 'CONTRACTOR', 'INTERN'].includes(params.get('type')) ? params.get('type') : '')
  return {
    employment_type: employmentType,
    date_posted: params.get('date_posted') || params.get('date') || '',
    remote: params.get('remote') === 'true' || rawType === 'remote',
    sort: params.get('sort') === 'date' ? 'date' : '',
  }
}

export default function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { jobs, loading, error, fallback, fetch, loadMore, hasMore } = useJobs()
  const { user } = useAuth()
  const { save: saveSearch, configured: accountStorageConfigured } = useSavedSearches({ load: false })
  const filters = useMemo(() => filtersFromParams(searchParams), [searchParams])
  const [showFilters, setShowFilters] = useState(false)
  const [savingSearch, setSavingSearch] = useState(false)
  const query = searchParams.get('q') || 'developer'
  const location = searchParams.get('loc') || ''

  const doSearch = useCallback((q, loc, employmentType, datePosted, remote) => {
    fetch({ query: q, location: loc, employment_type: employmentType, date_posted: datePosted, remote }, true)
  }, [fetch])

  useEffect(() => {
    doSearch(query, location, filters.employment_type, filters.date_posted, filters.remote)
  }, [doSearch, query, location, filters.employment_type, filters.date_posted, filters.remote])

  const updateUrl = (q, loc, nextFilters) => {
    const next = new URLSearchParams()
    if (q) next.set('q', q)
    if (loc) next.set('loc', loc)
    if (nextFilters.employment_type) next.set('type', nextFilters.employment_type)
    if (nextFilters.date_posted) next.set('date_posted', nextFilters.date_posted)
    if (nextFilters.remote) next.set('remote', 'true')
    if (nextFilters.sort) next.set('sort', nextFilters.sort)
    setSearchParams(next)
  }
  const handleSearch = ({ query: nextQuery, location: nextLocation }) => updateUrl(nextQuery, nextLocation, filters)
  const handleFilters = nextFilters => updateUrl(query, location, nextFilters)
  const handleSaveSearch = async () => {
    if (savingSearch || !accountStorageConfigured) return
    setSavingSearch(true)
    try {
      await saveSearch({ query, location, ...filters })
      toast.success('Search saved to your account.')
    } catch (saveError) {
      toast.error(saveError.message || 'Could not save this search.')
    } finally {
      setSavingSearch(false)
    }
  }

  const visibleJobs = useMemo(() => {
    if (filters.sort !== 'date') return jobs
    return [...jobs].sort((a, b) => (Date.parse(b.job_posted_at_datetime_utc || '') || 0) - (Date.parse(a.job_posted_at_datetime_utc || '') || 0))
  }, [jobs, filters.sort])
  const activeFilters = [
    filters.employment_type && { key: 'employment_type', label: EMPLOYMENT_LABELS[filters.employment_type] },
    filters.date_posted && { key: 'date_posted', label: DATE_LABELS[filters.date_posted] },
    filters.remote && { key: 'remote', label: 'Remote only' },
    filters.sort && { key: 'sort', label: 'Newest first' },
  ].filter(Boolean)
  const clearOne = key => updateUrl(query, location, { ...filters, [key]: key === 'remote' ? false : '' })
  const clearAll = () => updateUrl(query, location, { employment_type: '', date_posted: '', remote: false, sort: '' })

  return (
    <div className="page-shell py-7 sm:py-10">
      <div className="mb-8">
        <p className="eyebrow">Job discovery</p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-gray-900 dark:text-white sm:text-4xl">Find work that fits.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400">Search by role and place, then narrow the list to what matters to you.</p>
      </div>

      <div className="mb-6"><SearchBar onSearch={handleSearch} initialQuery={query} initialLocation={location} /></div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-gray-100">Results for “{query}”</h2>
          <p aria-live="polite" className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {loading ? 'Searching available listings…' : `${visibleJobs.length} ${visibleJobs.length === 1 ? 'listing' : 'listings'} in this page`}
            {location ? ` near ${location}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user ? (
            <button type="button" onClick={handleSaveSearch} disabled={savingSearch || !accountStorageConfigured} title={!accountStorageConfigured ? 'Account storage is not configured' : undefined} className="button-secondary min-h-10 px-3 text-xs sm:text-sm">
              <BookmarkPlus size={15} /> {savingSearch ? 'Saving…' : 'Save this search'}
            </button>
          ) : <Link to="/account" className="button-secondary min-h-10 px-3 text-xs sm:text-sm">Sign in to save</Link>}
          <button type="button" aria-expanded={showFilters} aria-controls="job-filter-panel" onClick={() => setShowFilters(open => !open)} className="button-secondary min-h-10 px-3 text-xs sm:text-sm lg:hidden">
            {showFilters ? <X size={15} /> : <SlidersHorizontal size={15} />} Filters{activeFilters.length ? ` · ${activeFilters.length}` : ''}
          </button>
        </div>
      </div>

      {activeFilters.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
          {activeFilters.map(filter => (
            <span key={filter.key} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-brand-200 bg-brand-50 pl-3 pr-1 text-xs font-medium text-brand-800 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
              {filter.label}
              <button type="button" onClick={() => clearOne(filter.key)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-brand-100 dark:hover:bg-brand-800" aria-label={`Remove ${filter.label} filter`}><X size={13} /></button>
            </span>
          ))}
          {activeFilters.length > 1 && <button type="button" onClick={clearAll} className="min-h-8 px-2 text-xs font-semibold text-gray-500 underline decoration-gray-300 underline-offset-4 hover:text-gray-900 dark:hover:text-gray-100">Clear all</button>}
        </div>
      )}

      {fallback && <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">The job provider is rate-limiting requests. Clearly labeled demo listings are shown temporarily.</p>}

      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7">
        <aside id="job-filter-panel" className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <div className="lg:sticky lg:top-24"><FilterPanel filters={filters} onChange={handleFilters} /></div>
        </aside>
        <section aria-label="Job search results" className="min-w-0">
          {loading && visibleJobs.length === 0 ? (
            <div role="status" aria-label="Loading job listings" className="grid grid-cols-1 gap-3 sm:grid-cols-2">{[...Array(6)].map((_, index) => <JobCardSkeleton key={index} />)}</div>
          ) : error && visibleJobs.length === 0 ? (
            <div role="alert" className="surface p-8 text-center sm:p-12">
              <p className="eyebrow">{error.message?.includes('not configured on the server') ? 'Search setup needed' : 'Search unavailable'}</p>
              <h2 className="mt-2 font-display text-2xl text-gray-900 dark:text-white">{error.message?.includes('not configured on the server') ? 'Job search is not connected yet.' : 'We couldn’t load these listings.'}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">{error.message?.includes('not configured on the server') ? 'A project owner needs to configure the job-provider key on the server. It is not required in browser settings.' : 'The job provider may be temporarily unavailable. Your search and filters are still here.'}</p>
              <button type="button" onClick={() => doSearch(query, location, filters.employment_type, filters.date_posted, filters.remote)} className="button-primary mt-5">Try again</button>
            </div>
          ) : visibleJobs.length === 0 ? (
            <div className="surface p-8 text-center sm:p-12">
              <p className="eyebrow">No matches yet</p>
              <h2 className="mt-2 font-display text-2xl text-gray-900 dark:text-white">Try widening your search.</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Use a broader role or location, or clear one of the active filters.</p>
              {activeFilters.length > 0 && <button type="button" onClick={clearAll} className="button-secondary mt-5">Clear filters</button>}
            </div>
          ) : (
            <>
              {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">More listings could not be loaded. Try again when your connection is ready.</p>}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {visibleJobs.map(job => <JobCard key={job.job_id} job={job} />)}
                {loading && [...Array(2)].map((_, index) => <JobCardSkeleton key={`loading-${index}`} />)}
              </div>
              {hasMore && !loading && <div className="mt-7 text-center"><button type="button" onClick={loadMore} className="button-secondary">Load more listings</button></div>}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
