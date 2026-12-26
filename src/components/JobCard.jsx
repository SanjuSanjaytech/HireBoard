import { useState } from 'react'
import { ArrowRight, Bookmark, Building2, Clock3, ExternalLink, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSaved } from '../hooks/useSaved'
import { formatEmploymentType, formatSalary, safeExternalUrl, timeAgo } from '../utils/helpers'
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
    <article aria-labelledby={`job-title-${job.job_id}`} className="job-card">
      <div className="job-card-mark">
        {job.employer_logo && !logoFailed ? <img src={job.employer_logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setLogoFailed(true)} /> : <Building2 size={19} aria-hidden="true" />}
      </div>
      <div className="job-card-content">
        <div className="job-card-heading">
          <div className="min-w-0 flex-1">
            <p className="job-card-company">{job.employer_name || 'Company not listed'}</p>
            <Link to={`/jobs/${encodeURIComponent(job.job_id)}`} className="job-card-title-link">
              <h3 id={`job-title-${job.job_id}`} className="job-card-title">{job.job_title || 'Untitled role'}</h3>
            </Link>
          </div>
          <button type="button" onClick={handleSave} disabled={saving || savedJobsLoading} aria-label={saved ? `Remove ${job.job_title} from saved jobs` : `Save ${job.job_title}`} aria-pressed={saved} className={`job-save-button ${saved ? 'job-save-button-active' : ''}`}>
            <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>

        <div className="job-card-tags">
          {job.job_employment_type && <span className="job-tag job-tag-type">{formatEmploymentType(job.job_employment_type)}</span>}
          {job.job_is_remote && <span className="job-tag job-tag-remote">Remote</span>}
          {salary && <span className="job-tag job-tag-salary">{salary}</span>}
        </div>

        <div className="job-card-bottom">
          <div className="job-card-meta">
            <span><MapPin size={14} aria-hidden="true" />{location}</span>
            <span><Clock3 size={14} aria-hidden="true" />{timeAgo(job.job_posted_at_datetime_utc)}</span>
          </div>
          <div className="job-card-actions">
            <Link to={`/jobs/${encodeURIComponent(job.job_id)}`} className="job-details-link">View details <ArrowRight size={14} aria-hidden="true" /></Link>
            {applyUrl ? <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="job-apply-link">Apply <ExternalLink size={13} aria-hidden="true" /></a> : <span className="job-apply-unavailable">Apply link unavailable</span>}
          </div>
        </div>
      </div>
    </article>
  )
}
