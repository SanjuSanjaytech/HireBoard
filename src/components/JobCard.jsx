import { useState } from 'react'
import { Bookmark, Building2, Clock3, ExternalLink, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSaved } from '../hooks/useSaved'
import { employmentBadgeColor, formatEmploymentType, formatSalary, safeExternalUrl, timeAgo } from '../utils/helpers'
import toast from 'react-hot-toast'

export default function JobCard({ job }) {
  const { toggle, isSaved, loading: savedJobsLoading } = useSaved()
  const [saving, setSaving] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const saved = isSaved(job.job_id)
  const applyUrl = safeExternalUrl(job.job_apply_link)
  const salary = formatSalary(job.job_min_salary, job.job_max_salary, job.job_salary_currency, job.job_salary_period)
  const location = [job.job_city, job.job_country].filter(Boolean).join(', ') || 'Location not specified'

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      const didSave = await toggle(job)
      if (didSave !== undefined) toast.success(didSave ? 'Job saved.' : 'Removed from saved jobs.')
    } catch (error) {
      toast.error(error.message || 'Could not update saved jobs.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <article aria-labelledby={`job-title-${job.job_id}`} className="group flex min-h-[240px] flex-col rounded-[20px] border border-slate-200 bg-white p-4 shadow-[0_3px_16px_rgba(17,28,55,.025)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-panel dark:border-slate-800 dark:bg-[#151c30] dark:hover:border-brand-700 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[14px] border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-[#10172a] dark:text-slate-300">
          {job.employer_logo && !logoFailed ? <img src={job.employer_logo} alt={`${job.employer_name || 'Company'} logo`} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain p-1" onError={() => setLogoFailed(true)} /> : <Building2 size={19} aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-gray-500 dark:text-gray-400">{job.employer_name || 'Company not listed'}</p>
          <Link to={`/jobs/${encodeURIComponent(job.job_id)}`} className="mt-1 block rounded-sm focus-visible:outline-offset-2">
            <h3 id={`job-title-${job.job_id}`} className="line-clamp-2 text-[0.98rem] font-extrabold leading-5 tracking-[-.02em] text-slate-950 transition-colors group-hover:text-brand-700 dark:text-slate-100 dark:group-hover:text-brand-300">{job.job_title || 'Untitled role'}</h3>
          </Link>
        </div>
        <button type="button" onClick={handleSave} disabled={saving || savedJobsLoading} aria-label={saved ? `Remove ${job.job_title} from saved jobs` : `Save ${job.job_title}`} aria-pressed={saved} className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors disabled:cursor-wait disabled:opacity-50 ${saved ? 'border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-200' : 'border-transparent text-gray-500 hover:border-gray-200 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-400 dark:hover:border-gray-700 dark:hover:bg-gray-800 dark:hover:text-brand-200'}`}>
          <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {job.job_employment_type && <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${employmentBadgeColor(job.job_employment_type)}`}>{formatEmploymentType(job.job_employment_type)}</span>}
        {job.job_is_remote && <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-bold text-cyan-900 dark:border-cyan-900/70 dark:bg-cyan-950/40 dark:text-cyan-200">Remote</span>}
        {salary && <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-900 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-200">{salary}</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
        <span className="inline-flex min-w-0 items-center gap-1.5"><MapPin size={13} className="shrink-0" aria-hidden="true" /><span className="truncate">{location}</span></span>
        <span className="inline-flex items-center gap-1.5"><Clock3 size={13} aria-hidden="true" />{timeAgo(job.job_posted_at_datetime_utc)}</span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Link to={`/jobs/${encodeURIComponent(job.job_id)}`} className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-semibold text-brand-800 underline-offset-4 hover:bg-brand-50 hover:underline dark:text-brand-300 dark:hover:bg-brand-900/30">View details</Link>
        {applyUrl ? <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand-800 px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-900 dark:bg-brand-500 dark:hover:bg-brand-400">Apply <ExternalLink size={12} aria-hidden="true" /></a> : <span className="text-xs text-gray-400">Apply link unavailable</span>}
      </div>
    </article>
  )
}
