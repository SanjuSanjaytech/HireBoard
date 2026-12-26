import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Check, Download, RotateCw, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useSaved } from '../hooks/useSaved'
import { useAuth } from '../hooks/useAuth'
import JobCard from '../components/JobCard'
import { downloadCsv, toCsv } from '../utils/csv'
import { formatEmploymentType, formatSalary, timeAgo } from '../utils/helpers'

export default function SavedJobs() {
  const { saved, loading, error, reload, clearAll } = useSaved()
  const { user, configured } = useAuth()
  const [clearing, setClearing] = useState(false)
  const [compareIds, setCompareIds] = useState([])
  const compareJobs = useMemo(() => compareIds.map(id => saved.find(job => job.job_id === id)).filter(Boolean), [compareIds, saved])

  const toggleCompare = jobId => {
    setCompareIds(current => current.includes(jobId)
      ? current.filter(id => id !== jobId)
      : current.length >= 3 ? current : [...current, jobId])
  }

  const exportSavedJobs = () => {
    const columns = [
      { label: 'Role', value: job => job.job_title },
      { label: 'Company', value: job => job.employer_name },
      { label: 'Location', value: job => [job.job_city, job.job_state, job.job_country].filter(Boolean).join(', ') },
      { label: 'Employment type', value: job => formatEmploymentType(job.job_employment_type) },
      { label: 'Salary', value: job => formatSalary(job.job_min_salary, job.job_max_salary, job.job_salary_currency, job.job_salary_period) },
      { label: 'Remote', value: job => job.job_is_remote ? 'Yes' : 'No' },
      { label: 'Application URL', value: job => job.job_apply_link },
    ]
    downloadCsv('hireboard-saved-jobs.csv', toCsv(saved, columns))
  }

  const handleClear = async () => {
    if (!window.confirm(`Remove all ${saved.length} saved ${saved.length === 1 ? 'job' : 'jobs'}?`)) return
    setClearing(true)
    try {
      await clearAll()
      toast.success('Saved jobs cleared.')
    } catch (clearError) {
      toast.error(clearError.message || 'Could not clear saved jobs.')
    } finally {
      setClearing(false)
    }
  }

  return (
    <section className="page-shell workspace-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow"><Bookmark size={13} aria-hidden="true" /> Your shortlist</p>
          <h1 className="display-heading">Saved jobs</h1>
          <p className="page-lede">A considered list of roles you want to come back to.</p>
        </div>
        {!loading && saved.length > 0 && <div className="heading-actions"><span className="heading-count">{saved.length} {saved.length === 1 ? 'role' : 'roles'}</span><button type="button" onClick={exportSavedJobs} className="button-secondary min-h-10 px-3 text-xs"><Download size={14} aria-hidden="true" />Export CSV</button><button type="button" disabled={clearing} onClick={handleClear} className="quiet-danger-button"><Trash2 size={14} aria-hidden="true" />Clear list</button></div>}
      </header>

      {configured && !user && <p className="mb-5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm leading-6 text-brand-950 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-100">These jobs are saved in this browser. <Link to="/account" className="font-semibold underline underline-offset-4">Sign in</Link> to keep saved jobs with your account on other devices.</p>}
      {error && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{error}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}

      {loading ? <div role="status" className="state-panel state-loading"><div className="state-spinner" /><span>Loading your shortlist…</span></div> : !error && saved.length === 0 ? (
        <div className="state-panel">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><Bookmark size={20} aria-hidden="true" /></span>
          <h2 className="mt-4 font-display text-2xl text-gray-950 dark:text-white">Your saved list is clear.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">When a role feels worth a second look, use its bookmark button and it will show up here.</p>
          <Link to="/jobs" className="button-primary mt-5">Browse jobs</Link>
        </div>
      ) : !error ? (
        <>
          <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">Choose up to three roles to compare side by side.</p>
          <div className="saved-jobs-grid">{saved.map(job => <div className="saved-job-compare-item" key={job.job_id}>
            <label className="saved-compare-toggle"><input type="checkbox" checked={compareIds.includes(job.job_id)} onChange={() => toggleCompare(job.job_id)} disabled={!compareIds.includes(job.job_id) && compareIds.length >= 3} /><span>{compareIds.includes(job.job_id) ? <><Check size={13} aria-hidden="true" /> Selected</> : 'Compare'}</span></label>
            <JobCard job={job} />
          </div>)}</div>
          {compareJobs.length > 0 && <section aria-labelledby="job-compare-heading" className="job-compare-panel">
            <div className="job-compare-heading"><div><p className="eyebrow">Decision view</p><h2 id="job-compare-heading">Compare roles <span>({compareJobs.length}/3)</span></h2></div><button type="button" onClick={() => setCompareIds([])} className="button-secondary min-h-9 px-3 text-xs"><X size={14} aria-hidden="true" />Clear comparison</button></div>
            <div className="job-compare-grid">{compareJobs.map(job => <article className="job-compare-card" key={job.job_id}>
              <div className="job-compare-card-heading"><div><p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{job.employer_name || 'Company not listed'}</p><h3>{job.job_title || 'Untitled job'}</h3></div><button type="button" aria-label={`Remove ${job.job_title || 'role'} from comparison`} onClick={() => toggleCompare(job.job_id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gray-200 text-gray-500 hover:text-red-700 dark:border-gray-700"><X size={14} aria-hidden="true" /></button></div>
              <dl><div><dt>Location</dt><dd>{[job.job_city, job.job_state, job.job_country].filter(Boolean).join(', ') || 'Not listed'}{job.job_is_remote ? ' · Remote' : ''}</dd></div><div><dt>Employment</dt><dd>{formatEmploymentType(job.job_employment_type) || 'Not listed'}</dd></div><div><dt>Compensation</dt><dd>{formatSalary(job.job_min_salary, job.job_max_salary, job.job_salary_currency, job.job_salary_period) || 'Not listed'}</dd></div><div><dt>Posted</dt><dd>{timeAgo(job.job_posted_at_datetime_utc) || 'Date unavailable'}</dd></div></dl>
              <Link to={`/jobs/${encodeURIComponent(job.job_id)}`} className="button-secondary mt-3 min-h-9 w-full justify-center px-3 text-xs">Review details</Link>
            </article>)}</div>
          </section>}
        </>
      ) : null}
    </section>
  )
}
