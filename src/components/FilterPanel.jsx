import { SlidersHorizontal, X } from 'lucide-react'

const TYPES = [
  { label: 'Any type', value: '' },
  { label: 'Full-time', value: 'FULLTIME' },
  { label: 'Part-time', value: 'PARTTIME' },
  { label: 'Contract', value: 'CONTRACTOR' },
  { label: 'Internship', value: 'INTERN' },
]

const DATES = [
  { label: 'Any time', value: '' },
  { label: 'Today', value: 'today' },
  { label: 'Past 3 days', value: '3days' },
  { label: 'Past week', value: 'week' },
  { label: 'Past month', value: 'month' },
]

const SORTS = [
  { label: 'Relevance', value: '' },
  { label: 'Newest', value: 'date' },
]

export default function FilterPanel({ filters, onChange }) {
  const set = (key, value) => onChange({ ...filters, [key]: value })
  const hasFilters = filters.employment_type || filters.date_posted || filters.remote || filters.sort

  return (
    <section aria-label="Job filters" className="surface filter-panel">
      <div className="filter-panel-header">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100"><SlidersHorizontal size={16} className="text-brand-700 dark:text-brand-300" /> Refine results</h2>
        {hasFilters && (
          <button
            type="button"
            onClick={() => onChange({ employment_type: '', date_posted: '', remote: false, sort: '' })}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-100"
          >
            <X size={13} /> Clear all
          </button>
        )}
      </div>

      <fieldset className="filter-group">
        <legend className="field-label">Employment type</legend>
        <div className="space-y-1">
          {TYPES.map(t => (
            <label key={t.value} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800">
              <input type="radio" name="employment-type" checked={filters.employment_type === t.value} onChange={() => set('employment_type', t.value)} className="h-4 w-4 accent-brand-700" />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="filter-group">
        <legend className="field-label">Workplace</legend>
        <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800">
          <input type="checkbox" checked={filters.remote} onChange={event => set('remote', event.target.checked)} className="h-4 w-4 rounded accent-brand-700" />
          Remote only
        </label>
      </fieldset>

      <fieldset className="filter-group">
        <legend className="field-label">Date posted</legend>
        <div className="space-y-1">
          {DATES.map(d => (
            <label key={d.value || 'any'} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800">
              <input type="radio" name="date-posted" checked={filters.date_posted === d.value} onChange={() => set('date_posted', d.value)} className="h-4 w-4 accent-brand-700" />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field-label" htmlFor="job-sort">Sort results</label>
      <select id="job-sort" value={filters.sort} onChange={event => set('sort', event.target.value)} className="field-control min-h-10 py-2 text-sm">
        {SORTS.map(option => <option key={option.value || 'relevance'} value={option.value}>{option.label}</option>)}
      </select>
    </section>
  )
}
