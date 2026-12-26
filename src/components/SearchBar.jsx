import { useEffect, useState } from 'react'
import { Search, MapPin } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function SearchBar({ onSearch, initialQuery = '', initialLocation = '', compact = false, variant = 'default' }) {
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
      <form onSubmit={submit} className="search-bar search-bar-compact">
        <label className="search-field">
          <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            aria-label="Job title, keyword, or company"
            required
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Role or company"
            className="search-input pl-9"
          />
        </label>
        <label className="search-field">
          <span className="sr-only">Location</span>
          <MapPin size={16} className="search-field-icon" aria-hidden="true" />
          <input id="compact-job-location" value={location} onChange={e => setLocation(e.target.value)} placeholder="Location or remote" className="search-input with-icon" />
        </label>
        <button type="submit" className="button-primary search-submit">
          Search
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={submit} className={`search-bar${variant === 'studio' ? ' studio-search' : ''}`}>
      <label className="search-field search-field-primary">
          <Search size={18} className="search-field-icon" aria-hidden="true" />
          <input
            aria-label="Job title, keyword, or company"
            required
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Role, skill, or company"
            className="search-input with-icon"
          />
      </label>
      <label className="search-field search-location-field">
          <span className="sr-only">Location</span>
          <MapPin size={18} className="search-field-icon" aria-hidden="true" />
          <input
            aria-label="Location"
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="City or remote"
            className="search-input with-icon"
          />
      </label>
        <button
          type="submit"
          className="button-primary search-submit"
        >
          <Search size={16} aria-hidden="true" />
          {variant === 'studio' ? 'Explore roles' : 'Search jobs'}
        </button>
    </form>
  )
}
