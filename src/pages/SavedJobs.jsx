import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, RotateCw, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useSaved } from '../hooks/useSaved'
import { useAuth } from '../hooks/useAuth'
import JobCard from '../components/JobCard'

export default function SavedJobs() {
  const { saved, loading, error, reload, clearAll } = useSaved()
  const { user, configured } = useAuth()
  const [clearing, setClearing] = useState(false)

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
    <section className="page-shell py-7 sm:py-10">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Your workspace</p>
          <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white sm:text-4xl">Saved jobs</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">A short list of roles you want to come back to.</p>
        </div>
        {!loading && saved.length > 0 && <div className="flex items-center gap-3"><p className="text-sm text-gray-500 dark:text-gray-400">{saved.length} saved</p><button type="button" disabled={clearing} onClick={handleClear} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-gray-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:hover:bg-red-950/40 dark:hover:text-red-300"><Trash2 size={13} aria-hidden="true" />Clear all</button></div>}
      </div>

      {configured && !user && <p className="mb-5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm leading-6 text-brand-950 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-100">These jobs are saved in this browser. <Link to="/account" className="font-semibold underline underline-offset-4">Sign in</Link> to keep saved jobs with your account on other devices.</p>}
      {error && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{error}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}

      {loading ? <div role="status" className="surface p-8 text-center text-sm text-gray-500">Loading saved jobs…</div> : !error && saved.length === 0 ? (
        <div className="surface px-6 py-12 text-center sm:px-10">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><Bookmark size={20} aria-hidden="true" /></span>
          <h2 className="mt-4 font-display text-2xl text-gray-950 dark:text-white">Your saved list is clear.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">When a role feels worth a second look, use its bookmark button and it will show up here.</p>
          <Link to="/jobs" className="button-primary mt-5">Browse jobs</Link>
        </div>
      ) : !error ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{saved.map(job => <JobCard key={job.job_id} job={job} />)}</div>
      ) : null}
    </section>
  )
}
