import { useEffect, useState, useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { SlidersHorizontal, X } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import FilterPanel from '../components/FilterPanel'
import JobCard from '../components/JobCard'
import { JobCardSkeleton } from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import { useJobs } from '../hooks/useJobs'

const EMPLOYMENT_TYPE_QUERY = {
  'full-time': 'FULLTIME',
  fulltime: 'FULLTIME',
  'part-time': 'PARTTIME',
  parttime: 'PARTTIME',
  contract: 'CONTRACTOR',
  contractor: 'CONTRACTOR',
  internship: 'INTERN',
  intern: 'INTERN',
}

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
  const { jobs, loading, error, fetch, loadMore, hasMore } = useJobs()
  const filters = useMemo(() => filtersFromParams(searchParams), [searchParams])
  const [showFilters, setShowFilters] = useState(false)
  const query = searchParams.get('q') || 'developer'
  const location = searchParams.get('loc') || ''

  const doSearch = useCallback((q, loc, employmentType, datePosted, remote) => {
    fetch({
      query: q,
      location: loc,
      employment_type: employmentType,
      date_posted: datePosted,
      remote,
    }, true)
  }, [fetch])

  useEffect(() => {
    doSearch(query, location, filters.employment_type, filters.date_posted, filters.remote)
  }, [doSearch, query, location, filters.employment_type, filters.date_posted, filters.remote])

  useEffect(() => {
    if (error) toast.error('Failed to load jobs. Check your API key.')
  }, [error])

  const handleSearch = ({ query: q, location: loc }) => {
    updateUrl(q, loc, filters)
  }

  const handleFilters = (f) => {
    updateUrl(query, location, f)
  }

  const updateUrl = (q, loc, f) => {
    const next = new URLSearchParams()
    if (q) next.set('q', q)
    if (loc) next.set('loc', loc)
    if (f.employment_type) next.set('type', f.employment_type)
    if (f.date_posted) next.set('date_posted', f.date_posted)
    if (f.remote) next.set('remote', 'true')
    if (f.sort) next.set('sort', f.sort)
    setSearchParams(next)
  }

  const visibleJobs = useMemo(() => {
    if (filters.sort !== 'date') return jobs
    return [...jobs].sort((a, b) => {
      const dateA = Date.parse(a.job_posted_at_datetime_utc || '') || 0
      const dateB = Date.parse(b.job_posted_at_datetime_utc || '') || 0
      return dateB - dateA
    })
  }, [jobs, filters.sort])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Search bar */}
      <div className="mb-6">
        <SearchBar onSearch={handleSearch} initialQuery={query} initialLocation={location} />
      </div>

      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {loading ? 'Searching...' : `${visibleJobs.length} jobs found`}
        </p>
        <button
          onClick={() => setShowFilters(o => !o)}
          className="lg:hidden flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          {showFilters ? <X size={15} /> : <SlidersHorizontal size={15} />}
          {showFilters ? 'Hide' : 'Filters'}
        </button>
      </div>

      <div className="flex gap-6">
        {/* Filter sidebar */}
        <aside className={`flex-shrink-0 w-56 ${showFilters ? 'block' : 'hidden'} lg:block`}>
          <div className="sticky top-24">
            <FilterPanel filters={filters} onChange={handleFilters} />
          </div>
        </aside>

        {/* Job list */}
        <main className="flex-1 min-w-0">
          {loading && visibleJobs.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[...Array(6)].map((_, i) => <JobCardSkeleton key={i} />)}
            </div>
          ) : error && visibleJobs.length === 0 ? (
            <EmptyState type="error" />
          ) : visibleJobs.length === 0 ? (
            <EmptyState type="search" />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleJobs.map(job => <JobCard key={job.job_id} job={job} />)}
                {loading && [...Array(2)].map((_, i) => <JobCardSkeleton key={`sk-${i}`} />)}
              </div>
              {hasMore && !loading && (
                <div className="mt-8 text-center">
                  <button
                    onClick={loadMore}
                    className="px-6 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 transition-all"
                  >
                    Load more jobs
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
