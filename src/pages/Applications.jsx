import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BriefcaseBusiness, ExternalLink, ListFilter, RotateCw, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApplications } from '../hooks/useApplications'
import { APPLICATION_STATUSES } from '../services/userDataService'
import { safeExternalUrl } from '../utils/helpers'

function ApplicationCard({ application, onUpdate, onRemove }) {
  const job = application.job_data || {}
  const [notes, setNotes] = useState(application.notes || '')
  const [busy, setBusy] = useState(false)
  const notesChanged = notes !== (application.notes || '')
  const applyUrl = safeExternalUrl(job.job_apply_link)

  useEffect(() => setNotes(application.notes || ''), [application.notes])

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
    <article aria-busy={busy} className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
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
      <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-800">
        <label htmlFor={`notes-${application.id}`} className="field-label">Private notes</label>
        <textarea id={`notes-${application.id}`} maxLength={4000} rows={3} disabled={busy} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Recruiter contact, next step, or a note for yourself" aria-describedby={`notes-hint-${application.id}`} className="field-control resize-y disabled:opacity-70" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p id={`notes-hint-${application.id}`} className="text-xs text-gray-500 dark:text-gray-400">{notes.length.toLocaleString()} / 4,000 characters</p>
          {notesChanged && <button type="button" disabled={busy} onClick={saveNotes} className="button-secondary min-h-9 px-3 text-xs">{busy ? 'Saving…' : 'Save notes'}</button>}
        </div>
      </div>
    </article>
  )
}

export default function Applications() {
  const { items, loading, error, update, remove, reload, configured, user } = useApplications()
  const [statusFilter, setStatusFilter] = useState('all')
  const visibleItems = useMemo(() => statusFilter === 'all' ? items : items.filter(item => item.status === statusFilter), [items, statusFilter])

  if (loading) return <div role="status" className="page-shell py-20 text-center text-sm text-gray-500">Loading your tracker…</div>

  if (!configured || !user) {
    return (
      <section className="page-shell max-w-3xl py-12 sm:py-20">
        <div className="surface mx-auto max-w-xl p-7 text-center sm:p-10">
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
    <section className="page-shell max-w-5xl py-7 sm:py-10">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Your workspace</p>
          <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white sm:text-4xl">Application tracker</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Update a status and keep the details you need for the next conversation.</p>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{items.length} {items.length === 1 ? 'role' : 'roles'} tracked</p>
      </div>

      {error && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{error}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}

      {!error && items.length === 0 ? (
        <div className="surface px-6 py-12 text-center sm:px-10">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><BriefcaseBusiness size={20} aria-hidden="true" /></span>
          <h2 className="mt-4 font-display text-2xl text-gray-950 dark:text-white">Your tracker is ready when you are.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Open a job and choose “Add to tracker” to save its details, set a status, and keep private notes.</p>
          <Link to="/jobs" className="button-primary mt-5">Find a role</Link>
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <label htmlFor="tracker-status-filter" className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300"><ListFilter size={15} aria-hidden="true" /> Show</label>
            <select id="tracker-status-filter" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className="field-control min-h-10 py-2 text-sm sm:w-56">
              <option value="all">All statuses ({items.length})</option>
              {APPLICATION_STATUSES.map(status => <option key={status.value} value={status.value}>{status.label} ({items.filter(item => item.status === status.value).length})</option>)}
            </select>
          </div>
          {visibleItems.length ? <div className="space-y-3">{visibleItems.map(application => <ApplicationCard key={application.id} application={application} onUpdate={update} onRemove={remove} />)}</div> : <div className="surface p-8 text-center text-sm text-gray-600 dark:text-gray-400">No tracked roles use this status yet.</div>}
        </>
      ) : null}
    </section>
  )
}
