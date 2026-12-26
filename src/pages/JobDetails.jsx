import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, MapPin, Clock, Building2, ExternalLink, Bookmark, CheckCircle, Star } from 'lucide-react'
import toast from 'react-hot-toast'
import { getJobDetails, getSimilarJobs } from '../services/jobService'
import { useSaved } from '../hooks/useSaved'
import { useAuth } from '../hooks/useAuth'
import { useApplications } from '../hooks/useApplications'
import { useCareerLibrary } from '../hooks/useCareerLibrary'
import { JobDetailSkeleton} from '../components/LoadingSkeleton'
import JobCard from '../components/JobCard'
import { timeAgo, formatSalary, formatEmploymentType, employmentBadgeColor, safeExternalUrl } from '../utils/helpers'


export default function JobDetails() {
  const { id } = useParams()
  const { toggle, isSaved, loading: savedJobsLoading } = useSaved()
  const { user, configured } = useAuth()
  const { items: applications, track, loading: applicationsLoading } = useApplications()
  const { companies, follow, unfollow } = useCareerLibrary()
  const [saving, setSaving] = useState(false)
  const [tracking, setTracking] = useState(false)
  const [watchingCompany, setWatchingCompany] = useState(false)
  const [job, setJob] = useState(null)
  const [similar, setSimilar] = useState([])
  const [similarError, setSimilarError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    window.scrollTo(0, 0)
    setLoading(true)
    setError(null)
    setJob(null)
    setSimilar([])
    setSimilarError(false)
    getJobDetails(id, controller.signal)
      .then(d => {
        if (!active) return
        setJob(d.data?.[0] || null)
        setLoading(false)
      })
      .catch(requestError => {
        if (!active || requestError.name === 'AbortError') return
        setError(requestError.message || 'Failed to load job details')
        setLoading(false)
      })

    if (!id.startsWith('mock-')) {
      getSimilarJobs(id, controller.signal)
        .then(d => {
          if (active) setSimilar(d.data?.slice(0, 4) || [])
        })
        .catch(requestError => {
          if (active && requestError.name !== 'AbortError') setSimilarError(true)
        })
    }

    return () => {
      active = false
      controller.abort()
    }
  }, [id, retryCount])

  if (loading) return (
    <div role="status" aria-label="Loading job details" className="page-shell job-detail-page">
      <JobDetailSkeleton />
    </div>
  )

  if (error || !job) return (
    <div className="page-shell workspace-page max-w-4xl">
      <div role="alert" className="state-panel">
        <p className="eyebrow">Job details</p>
        <h1 className="mt-2 font-display text-2xl text-gray-950 dark:text-white">{error || 'This job could not be found.'}</h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">The listing may have expired at its original source. You can retry or return to search.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setRetryCount(value => value + 1)} className="button-primary">Try again</button>
          <Link to="/jobs" className="button-secondary">Back to jobs</Link>
        </div>
      </div>
    </div>
  )

  const saved = isSaved(job.job_id)
  const trackedApplication = applications.find(item => item.job_id === job.job_id)
  const salary = formatSalary(job.job_min_salary, job.job_max_salary, job.job_salary_currency, job.job_salary_period)
  const applyUrl = safeExternalUrl(job.job_apply_link)
  const employerWebsiteUrl = safeExternalUrl(job.employer_website)
  const companyKey = String(job.employer_name || '').trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const followedCompany = companies.find(company => company.company_name.trim().toLowerCase() === String(job.employer_name || '').trim().toLowerCase())

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      const didSave = await toggle(job)
      if (didSave !== undefined) {
        toast.success(didSave ? 'Job saved!' : 'Removed from saved jobs', { icon: didSave ? '🔖' : '🗑️' })
      }
    } catch (saveError) {
      toast.error(saveError.message || 'Could not update saved jobs.')
    } finally {
      setSaving(false)
    }
  }

  const handleTrack = async () => {
    if (tracking) return
    setTracking(true)
    try {
      await track(job)
      toast.success('Job added to your application tracker.')
    } catch (trackError) {
      toast.error(trackError.message || 'Could not add this job to your tracker.', { id: 'application-track-error' })
    } finally {
      setTracking(false)
    }
  }

  const handleCompanyWatch = async () => {
    if (watchingCompany) return
    setWatchingCompany(true)
    try {
      if (followedCompany) {
        await unfollow(followedCompany.id)
        toast.success('Company removed from your watchlist.')
      } else {
        await follow({ company_name: job.employer_name, employer_website: job.employer_website, employer_logo: job.employer_logo })
        toast.success('Company added to your watchlist.')
      }
    } catch (watchError) {
      toast.error(watchError.message || 'Could not update your company watchlist.')
    } finally {
      setWatchingCompany(false)
    }
  }

  const renderList = (items) => {
    if (!items || !items.length) return null
    return (
      <ul className="space-y-2 mt-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
            <CheckCircle size={14} className="text-accent-500 mt-0.5 flex-shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="page-shell job-detail-page">
      <Link to="/jobs" className="detail-back-link">
        <ArrowLeft size={15} /> Back to Jobs
      </Link>

      <div className="job-detail-layout">
        {/* Main content */}
        <div className="job-detail-content">
          {/* Header card */}
          <div className="detail-card detail-job-heading animate-fade-in">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 flex items-center justify-center flex-shrink-0 overflow-hidden">
                {job.employer_logo
                  ? <img src={job.employer_logo} alt={job.employer_name} className="w-12 h-12 object-contain" />
                  : <Building2 size={24} className="text-gray-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="display-heading">{job.job_title}</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{job.employer_name}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${employmentBadgeColor(job.job_employment_type)}`}>
                    {formatEmploymentType(job.job_employment_type)}
                  </span>
                  {job.job_is_remote && (
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">Remote</span>
                  )}
                  {salary && (
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">{salary}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="detail-job-facts">
              {(job.job_city || job.job_country) && (
                <span className="flex items-center gap-1"><MapPin size={12} />{[job.job_city, job.job_country].filter(Boolean).join(', ')}</span>
              )}
              <span className="flex items-center gap-1"><Clock size={12} />{timeAgo(job.job_posted_at_datetime_utc)}</span>
            </div>
          </div>

          {/* Description */}
          {job.job_description && (
            <div className="detail-card detail-description">
              <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Job Description</h2>
              <div className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line">
                {job.job_description}
              </div>
            </div>
          )}

          {/* Responsibilities */}
          {job.job_highlights?.Responsibilities?.length > 0 && (
            <div className="detail-card">
              <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Responsibilities</h2>
              {renderList(job.job_highlights.Responsibilities)}
            </div>
          )}

          {/* Qualifications */}
          {job.job_highlights?.Qualifications?.length > 0 && (
            <div className="detail-card">
              <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Requirements</h2>
              {renderList(job.job_highlights.Qualifications)}
            </div>
          )}

          {/* Benefits */}
          {job.job_highlights?.Benefits?.length > 0 && (
            <div className="detail-card">
              <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Benefits</h2>
              {renderList(job.job_highlights.Benefits)}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Apply card */}
          <div className="detail-card detail-action-panel">
            {applyUrl ? (
              <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="button-primary mb-3 w-full">Apply on original site <ExternalLink size={14} aria-hidden="true" /></a>
            ) : (
              <p role="status" className="mb-3 rounded-xl bg-gray-50 px-3 py-3 text-center text-xs leading-5 text-gray-600 dark:bg-gray-800 dark:text-gray-300">The job source did not provide an application link.</p>
            )}
            <button
              onClick={handleSave}
              disabled={saving || savedJobsLoading}
              className={`w-full flex items-center justify-center gap-2 px-5 py-3 border rounded-xl font-medium text-sm transition-colors ${
                saved
                  ? 'border-brand-200 bg-brand-50 text-brand-600 dark:border-brand-800 dark:bg-brand-900/20 dark:text-brand-400'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300 hover:text-brand-600'
              }`}
            >
              <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
              {saved ? 'Saved' : 'Save Job'}
            </button>
            {configured && user ? (
              trackedApplication ? (
                <Link to="/applications" className="w-full mt-3 flex items-center justify-center px-5 py-3 border border-accent-200 dark:border-accent-800 text-accent-700 dark:text-accent-300 font-medium rounded-xl text-sm">
                  In tracker · View tracker
                </Link>
              ) : (
                <button type="button" onClick={handleTrack} disabled={tracking || applicationsLoading} className="w-full mt-3 px-5 py-3 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-brand-300 hover:text-brand-600 disabled:opacity-50 font-medium rounded-xl text-sm">
                  {applicationsLoading ? 'Loading tracker…' : tracking ? 'Adding…' : 'Add to tracker'}
                </button>
              )
            ) : (
              <Link to="/account" className="w-full mt-3 flex items-center justify-center px-5 py-3 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-brand-300 hover:text-brand-600 font-medium rounded-xl text-sm">
                Sign in to track
              </Link>
            )}

            {/* Company info */}
            <div className="mt-5 pt-5 border-t border-gray-50 dark:border-gray-800 space-y-3">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Company</p>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center overflow-hidden">
                  {job.employer_logo
                    ? <img src={job.employer_logo} alt="" className="w-7 h-7 object-contain" />
                    : <Building2 size={14} className="text-gray-400" />}
                </div>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{job.employer_name}</span>
              </div>
              {employerWebsiteUrl && (
                <a href={employerWebsiteUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-700 hover:underline flex items-center gap-1 dark:text-brand-300">
                  Visit website <ExternalLink size={10} />
                </a>
              )}
              {configured && user ? <button type="button" disabled={watchingCompany || !job.employer_name} onClick={handleCompanyWatch} className="button-secondary mt-2 min-h-10 w-full px-3 text-xs"><Star size={14} fill={followedCompany ? 'currentColor' : 'none'} aria-hidden="true" />{watchingCompany ? 'Updating…' : followedCompany ? 'Following company · Remove' : 'Follow company'}</button> : <Link to="/account" className="button-secondary mt-2 min-h-10 w-full justify-center px-3 text-xs"><Star size={14} aria-hidden="true" />Sign in to follow company</Link>}
              {configured && user && <Link to="/companies" className="mt-1 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-800 hover:underline dark:text-brand-300">Open company watchlist <ExternalLink size={12} aria-hidden="true" /></Link>}
              {configured && user && companyKey && <Link to={`/companies/${encodeURIComponent(companyKey)}`} className="mt-1 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-800 hover:underline dark:text-brand-300">Company workspace <ExternalLink size={12} aria-hidden="true" /></Link>}
            </div>
          </div>
        </div>
      </div>

      {/* Similar jobs */}
      {similar.length > 0 && (
        <section className="similar-jobs-section">
          <h2 className="font-display text-xl font-bold text-gray-900 dark:text-gray-100 mb-5">Similar Jobs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {similar.map(j => <JobCard key={j.job_id} job={j} />)}
          </div>
        </section>
      )}
      {similarError && <p role="status" className="mt-8 text-sm text-gray-500 dark:text-gray-400">Similar jobs could not be loaded right now.</p>}
    </div>
  )
}
