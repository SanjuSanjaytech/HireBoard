import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BriefcaseBusiness, CalendarDays, Download, ExternalLink, History, ListFilter, RotateCw, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApplications } from '../hooks/useApplications'
import { APPLICATION_STATUSES } from '../services/userDataService'
import { safeExternalUrl } from '../utils/helpers'
import { downloadCalendarEvent } from '../utils/calendar'
import { downloadCsv, toCsv } from '../utils/csv'
import { useCareerLibrary } from '../hooks/useCareerLibrary'

function ApplicationCard({ application, onUpdate, onRemove, resumes }) {
  const job = application.job_data || {}
  const [notes, setNotes] = useState(application.notes || '')
  const [busy, setBusy] = useState(false)
  const [plan, setPlan] = useState(() => ({
    follow_up_at: application.follow_up_at || '',
    interview_at: application.interview_at || '',
    contact_name: application.contact_name || '',
    contact_email: application.contact_email || '',
    resume_id: application.resume_id || '',
  }))
  const notesChanged = notes !== (application.notes || '')
  const planChanged = ['follow_up_at', 'interview_at', 'contact_name', 'contact_email', 'resume_id'].some(key => (plan[key] || '') !== (application[key] || ''))
  const applyUrl = safeExternalUrl(job.job_apply_link)

  useEffect(() => setNotes(application.notes || ''), [application.notes])
  useEffect(() => setPlan({
    follow_up_at: application.follow_up_at || '',
    interview_at: application.interview_at || '',
    contact_name: application.contact_name || '',
    contact_email: application.contact_email || '',
    resume_id: application.resume_id || '',
  }), [application.follow_up_at, application.interview_at, application.contact_name, application.contact_email, application.resume_id])

  const updateStatus = async status => {
    setBusy(true)
    try {
      await onUpdate(application.id, { status })
      toast.success('Application status updated.')
    } catch (error) {
      toast.error(error.message || 'Could not update the application.')
    } finally {
      setBusy(false)
    }
  }

  const saveNotes = async () => {
    setBusy(true)
    try {
      await onUpdate(application.id, { notes })
      toast.success('Private notes saved.')
    } catch (error) {
      toast.error(error.message || 'Could not save these notes.')
    } finally {
      setBusy(false)
    }
  }

  const savePlan = async () => {
    setBusy(true)
    try {
      await onUpdate(application.id, plan)
      toast.success('Application plan saved.')
    } catch (error) {
      toast.error(error.message || 'Could not save the application plan.')
    } finally {
      setBusy(false)
    }
  }

  const addCalendarEvent = (date, kind) => {
    try {
      downloadCalendarEvent({
        date,
        title: `${kind}: ${job.job_title || 'Job application'}`,
        description: [job.employer_name, plan.contact_name && `Contact: ${plan.contact_name}`].filter(Boolean).join(' · '),
        url: applyUrl || '',
        uid: `${application.id}-${kind.toLowerCase().replaceAll(' ', '-')}-hireboard`,
      })
    } catch (error) {
      toast.error(error.message || 'Could not create a calendar file.')
    }
  }

  const remove = async () => {
    if (!window.confirm(`Remove ${job.job_title || 'this job'} from your tracker?`)) return
    setBusy(true)
    try {
      await onRemove(application.id)
      toast.success('Application removed from tracker.')
    } catch (error) {
      toast.error(error.message || 'Could not remove this application.')
      setBusy(false)
    }
  }

  return (
    <article aria-busy={busy} className="tracker-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link to={`/jobs/${encodeURIComponent(application.job_id)}`} className="rounded-sm font-semibold text-gray-950 underline decoration-gray-300 underline-offset-4 hover:text-brand-800 dark:text-gray-100 dark:hover:text-brand-300">{job.job_title || 'Untitled job'}</Link>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{[job.employer_name, job.job_city, job.job_country].filter(Boolean).join(' · ') || 'Company details unavailable'}</p>
          {application.applied_at && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Marked applied {new Date(application.applied_at).toLocaleDateString()}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`status-${application.id}`} className="sr-only">Status for {job.job_title || 'this job'}</label>
          <select id={`status-${application.id}`} disabled={busy} value={application.status} onChange={event => updateStatus(event.target.value)} className="field-control min-h-10 w-auto min-w-40 py-2 text-xs font-semibold">
            {APPLICATION_STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
          {applyUrl && <a href={applyUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open original application page for ${job.job_title || 'this job'}`} className="grid h-10 w-10 place-items-center rounded-xl border border-gray-200 text-gray-600 hover:border-brand-300 hover:text-brand-800 dark:border-gray-700 dark:text-gray-300 dark:hover:text-brand-300"><ExternalLink size={15} aria-hidden="true" /></a>}
          <button type="button" disabled={busy} onClick={remove} aria-label={`Remove ${job.job_title || 'job'} from tracker`} className="grid h-10 w-10 place-items-center rounded-xl border border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-700 disabled:opacity-50 dark:border-gray-700 dark:hover:border-red-900 dark:hover:text-red-300"><Trash2 size={15} aria-hidden="true" /></button>
        </div>
      </div>
      <div className="tracker-notes">
        <label htmlFor={`notes-${application.id}`} className="field-label">Private notes</label>
        <textarea id={`notes-${application.id}`} maxLength={4000} rows={3} disabled={busy} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Recruiter contact, next step, or a note for yourself" aria-describedby={`notes-hint-${application.id}`} className="field-control resize-y disabled:opacity-70" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p id={`notes-hint-${application.id}`} className="text-xs text-gray-500 dark:text-gray-400">{notes.length.toLocaleString()} / 4,000 characters</p>
          {notesChanged && <button type="button" disabled={busy} onClick={saveNotes} className="button-secondary min-h-9 px-3 text-xs">{busy ? 'Saving…' : 'Save notes'}</button>}
        </div>
      </div>
      <section className="tracker-timeline" aria-label={`Status timeline for ${job.job_title || 'this application'}`}>
        <div className="tracker-timeline-heading"><History size={14} aria-hidden="true" /><h3>Status history</h3></div>
        {application.timeline?.length ? <ol>{[...application.timeline].reverse().slice(0, 5).map(event => {
          const previous = APPLICATION_STATUSES.find(status => status.value === event.from_status)?.label
          const next = APPLICATION_STATUSES.find(status => status.value === event.to_status)?.label || event.to_status
          return <li key={event.id}><span className="tracker-timeline-dot" aria-hidden="true" /><div><p>{previous ? `${previous} → ${next}` : `Added to tracker · ${next}`}</p><time dateTime={event.occurred_at}>{new Date(event.occurred_at).toLocaleString()}</time></div></li>
        })}</ol> : <p className="tracker-timeline-empty">Status changes will appear here after the workflow migration is applied.</p>}
      </section>
      <div className="tracker-plan">
        <div className="tracker-plan-heading"><div><h3>Next steps</h3><p>Dates and contacts stay private in your tracker.</p></div></div>
        <div className="tracker-plan-fields">
          <div><label className="field-label" htmlFor={`follow-up-${application.id}`}>Follow-up date</label><div className="tracker-date-control"><input id={`follow-up-${application.id}`} type="date" disabled={busy} value={plan.follow_up_at} onChange={event => setPlan(current => ({ ...current, follow_up_at: event.target.value }))} className="field-control" />{plan.follow_up_at && <button type="button" disabled={busy} onClick={() => addCalendarEvent(plan.follow_up_at, 'Follow up')} className="button-secondary min-h-10 px-3 text-xs"><CalendarDays size={13} aria-hidden="true" />Calendar</button>}</div></div>
          <div><label className="field-label" htmlFor={`interview-${application.id}`}>Interview date</label><div className="tracker-date-control"><input id={`interview-${application.id}`} type="date" disabled={busy} value={plan.interview_at} onChange={event => setPlan(current => ({ ...current, interview_at: event.target.value }))} className="field-control" />{plan.interview_at && <button type="button" disabled={busy} onClick={() => addCalendarEvent(plan.interview_at, 'Interview')} className="button-secondary min-h-10 px-3 text-xs"><CalendarDays size={13} aria-hidden="true" />Calendar</button>}</div></div>
          <div><label className="field-label" htmlFor={`contact-name-${application.id}`}>Contact name</label><input id={`contact-name-${application.id}`} maxLength={120} disabled={busy} value={plan.contact_name} onChange={event => setPlan(current => ({ ...current, contact_name: event.target.value }))} placeholder="Recruiter or hiring manager" className="field-control" /></div>
          <div><label className="field-label" htmlFor={`contact-email-${application.id}`}>Contact email</label><input id={`contact-email-${application.id}`} type="email" maxLength={254} disabled={busy} value={plan.contact_email} onChange={event => setPlan(current => ({ ...current, contact_email: event.target.value }))} placeholder="name@company.com" className="field-control" /></div>
          <div className="tracker-resume-field"><label className="field-label" htmlFor={`resume-${application.id}`}>Private resume reference</label><select id={`resume-${application.id}`} disabled={busy || !resumes.length} value={plan.resume_id} onChange={event => setPlan(current => ({ ...current, resume_id: event.target.value }))} className="field-control"><option value="">No resume selected</option>{resumes.map(resume => <option key={resume.id} value={resume.id}>{resume.name}</option>)}</select>{!resumes.length && <p className="mt-1 text-xs text-gray-500">Add a PDF in Account to reference it here.</p>}</div>
        </div>
        {planChanged && <button type="button" disabled={busy} onClick={savePlan} className="button-secondary mt-3 min-h-9 px-3 text-xs">{busy ? 'Saving…' : 'Save next steps'}</button>}
      </div>
    </article>
  )
}

export default function Applications() {
  const { items, loading, error, update, remove, reload, configured, user } = useApplications()
  const { resumes } = useCareerLibrary()
  const [statusFilter, setStatusFilter] = useState('all')
  const visibleItems = useMemo(() => statusFilter === 'all' ? items : items.filter(item => item.status === statusFilter), [items, statusFilter])

  const exportApplications = () => {
    const columns = [
      { label: 'Role', value: item => item.job_data?.job_title },
      { label: 'Company', value: item => item.job_data?.employer_name },
      { label: 'Status', value: item => APPLICATION_STATUSES.find(status => status.value === item.status)?.label || item.status },
      { label: 'Applied', value: item => item.applied_at ? new Date(item.applied_at).toLocaleDateString() : '' },
      { label: 'Follow-up', value: item => item.follow_up_at },
      { label: 'Interview', value: item => item.interview_at },
      { label: 'Contact', value: item => item.contact_name },
      { label: 'Application URL', value: item => item.job_data?.job_apply_link },
    ]
    downloadCsv('hireboard-applications.csv', toCsv(items, columns))
  }

  if (loading) return <div role="status" className="page-shell workspace-page"><div className="state-panel state-loading"><div className="state-spinner" /><span>Loading your tracker…</span></div></div>

  if (!configured || !user) {
    return (
      <section className="page-shell workspace-page">
        <div className="state-panel mx-auto max-w-xl">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><BriefcaseBusiness size={19} aria-hidden="true" /></span>
          <p className="eyebrow mt-5">Application tracker</p>
          <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white">Keep your next steps close.</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">{configured ? 'Sign in to track application progress and private notes.' : 'Account storage is not connected, so application tracking is unavailable.'}</p>
          {configured && <Link to="/account" className="button-primary mt-6">Sign in to continue</Link>}
        </div>
      </section>
    )
  }

  return (
    <section className="page-shell workspace-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow"><BriefcaseBusiness size={13} aria-hidden="true" /> Your next steps</p>
          <h1 className="display-heading">Application tracker</h1>
          <p className="page-lede">A clear view of where each conversation stands and what comes next.</p>
        </div>
        <div className="heading-actions"><span className="heading-count">{items.length} {items.length === 1 ? 'role' : 'roles'} tracked</span>{items.length > 0 && <button type="button" onClick={exportApplications} className="button-secondary min-h-10 px-3 text-xs"><Download size={14} aria-hidden="true" />Export CSV</button>}</div>
      </header>

      {error && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{error}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}

      {!error && items.length === 0 ? (
        <div className="state-panel">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><BriefcaseBusiness size={20} aria-hidden="true" /></span>
          <h2 className="mt-4 font-display text-2xl text-gray-950 dark:text-white">Your tracker is ready when you are.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Open a job and choose “Add to tracker” to save its details, set a status, and keep private notes.</p>
          <Link to="/jobs" className="button-primary mt-5">Find a role</Link>
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="tracker-toolbar">
            <label htmlFor="tracker-status-filter" className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300"><ListFilter size={15} aria-hidden="true" /> Filter by status</label>
            <select id="tracker-status-filter" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className="field-control min-h-10 py-2 text-sm sm:w-56">
              <option value="all">All statuses ({items.length})</option>
              {APPLICATION_STATUSES.map(status => <option key={status.value} value={status.value}>{status.label} ({items.filter(item => item.status === status.value).length})</option>)}
            </select>
          </div>
          {visibleItems.length ? <div className="tracker-list">{visibleItems.map(application => <ApplicationCard key={application.id} application={application} onUpdate={update} onRemove={remove} resumes={resumes} />)}</div> : <div className="state-panel state-panel-compact">No tracked roles use this status yet.</div>}
        </>
      ) : null}
    </section>
  )
}
