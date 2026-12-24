import { useEffect, useState } from 'react'
import { Search, MapPin } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function SearchBar({ onSearch, initialQuery = '', initialLocation = '', compact = false }) {
  const [query, setQuery] = useState(initialQuery)
  const [location, setLocation] = useState(initialLocation)
  const navigate = useNavigate()

  useEffect(() => {
    setQuery(initialQuery)
    setLocation(initialLocation)
  }, [initialQuery, initialLocation])

  const submit = (e) => {
    e.preventDefault()
    const cleanQuery = query.trim()
    const cleanLocation = location.trim()
    if (!cleanQuery) return
    if (onSearch) {
      onSearch({ query: cleanQuery, location: cleanLocation })
    } else {
      const params = new URLSearchParams({ q: cleanQuery })
      if (cleanLocation) params.set('loc', cleanLocation)
      navigate(`/jobs?${params.toString()}`)
    }
  }

  if (compact) {
    return (
      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_auto]">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            aria-label="Job title, keyword, or company"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Role or company"
            className="field-control pl-9"
          />
        </div>
        <label className="sr-only" htmlFor="compact-job-location">Location</label>
        <input id="compact-job-location" value={location} onChange={e => setLocation(e.target.value)} placeholder="Location or remote" className="field-control" />
        <button type="submit" className="button-primary">
          Search
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={submit} className="w-full">
      <div className="grid gap-1 rounded-[17px] border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-[#10172a] sm:grid-cols-[minmax(0,1.1fr)_1px_minmax(0,0.8fr)_auto] sm:items-center sm:gap-2 sm:p-1.5">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            aria-label="Job title, keyword, or company"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Role, skill, or company"
            className="h-12 w-full rounded-xl bg-transparent pl-11 pr-3 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-100"
          />
        </div>
        <div className="hidden h-8 bg-gray-200 dark:bg-gray-700 sm:block" />
        <div className="relative flex-1">
          <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            aria-label="Location"
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="City or remote"
            className="h-12 w-full rounded-xl bg-transparent pl-11 pr-3 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-100"
          />
        </div>
        <button
          type="submit"
          className="button-primary px-5"
        >
          <Search size={16} />
          Search jobs
        </button>
      </div>
    </form>
  )
}
