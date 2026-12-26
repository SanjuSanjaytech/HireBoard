import { Link } from 'react-router-dom'
import { Building2, ExternalLink, RotateCw, Search, Star, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useCareerLibrary } from '../hooks/useCareerLibrary'

export default function Companies() {
  const { companies, loading, error, reload, unfollow, configured, user } = useCareerLibrary()

  const removeCompany = async company => {
    try {
      await unfollow(company.id)
      toast.success(`${company.company_name} removed from your watchlist.`)
    } catch (removeError) {
      toast.error(removeError.message || 'Could not update your company watchlist.')
    }
  }

  if (!configured || !user) return <section className="page-shell workspace-page"><div className="state-panel mx-auto max-w-xl">
    <span className="empty-icon mx-auto"><Star size={20} aria-hidden="true" /></span>
    <p className="eyebrow mt-5">Company watchlist</p>
    <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white">Keep an eye on employers.</h1>
    <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Your watchlist is private to your account. Sign in to save employers you want to revisit.</p>
    {configured && <Link to="/account" className="button-primary mt-6">Sign in to continue</Link>}
  </div></section>

  return <section className="page-shell workspace-page">
    <header className="page-heading">
      <div><p className="eyebrow"><Star size={13} aria-hidden="true" /> Company watchlist</p><h1 className="display-heading">Companies</h1><p className="page-lede">Employers you want to keep within reach. Search listings to see currently indexed roles.</p></div>
      <span className="heading-count">{companies.length} {companies.length === 1 ? 'company' : 'companies'}</span>
    </header>
    {error && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{error}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}
    {loading ? <div role="status" className="state-panel state-loading"><div className="state-spinner" /><span>Loading your company watchlist…</span></div> : !error && companies.length === 0 ? <div className="state-panel">
      <span className="empty-icon mx-auto"><Building2 size={20} aria-hidden="true" /></span><h2 className="mt-4 font-display text-2xl text-gray-950 dark:text-white">No companies saved yet.</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Open a job and follow its employer to build a private list of organizations you care about.</p><Link to="/jobs" className="button-primary mt-5">Explore jobs</Link>
    </div> : !error ? <ul className="company-watchlist">{companies.map(company => {
      const searchHref = `/jobs?q=${encodeURIComponent(company.company_name)}`
      return <li className="company-watchlist-card" key={company.id}>
        <div className="company-watchlist-mark">{company.employer_logo ? <img src={company.employer_logo} alt="" loading="lazy" /> : <Building2 size={20} aria-hidden="true" />}</div>
        <div className="min-w-0 flex-1"><h2><Link to={`/companies/${encodeURIComponent(company.company_key)}`}>{company.company_name}</Link></h2><p>Search listings currently indexed for this employer.</p><div className="company-watchlist-actions"><Link className="button-primary min-h-9 px-3 text-xs" to={searchHref}><Search size={13} aria-hidden="true" />Search roles</Link>{company.employer_website && <a className="button-secondary min-h-9 px-3 text-xs" href={company.employer_website} target="_blank" rel="noopener noreferrer">Company website <ExternalLink size={12} aria-hidden="true" /></a>}</div></div>
        <button type="button" onClick={() => removeCompany(company)} aria-label={`Remove ${company.company_name} from watchlist`} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-700 dark:border-gray-700 dark:hover:border-red-900 dark:hover:text-red-300"><Trash2 size={15} aria-hidden="true" /></button>
      </li>
    })}</ul> : null}
  </section>
}
