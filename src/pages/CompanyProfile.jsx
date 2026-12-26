import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Building2, ExternalLink, RotateCw, Search, Star } from 'lucide-react'
import toast from 'react-hot-toast'
import { useCareerLibrary } from '../hooks/useCareerLibrary'

export default function CompanyProfile() {
  const { companyKey } = useParams()
  const { companies, loading, error, reload, follow, unfollow, configured, user } = useCareerLibrary()
  const company = companies.find(item => item.company_key === companyKey)
  const searchHref = `/jobs?q=${encodeURIComponent(company?.company_name || companyKey || '')}`

  const toggleWatch = async () => {
    try {
      if (company) {
        await unfollow(company.id)
        toast.success('Company removed from your watchlist.')
      } else {
        const name = String(companyKey || '').replaceAll('-', ' ').trim()
        if (!name) throw new Error('A company name is required.')
        await follow({ company_name: name })
        toast.success('Company added to your watchlist.')
      }
    } catch (actionError) {
      toast.error(actionError.message || 'Could not update your watchlist.')
    }
  }

  if (loading) return <div role="status" className="page-shell workspace-page"><div className="state-panel state-loading"><div className="state-spinner" /><span>Loading company details…</span></div></div>
  if (error) return <section className="page-shell workspace-page"><div className="state-panel mx-auto max-w-xl"><p className="eyebrow">Company workspace</p><h1 className="mt-2 font-display text-2xl text-gray-950 dark:text-white">Company details are unavailable.</h1><p role="alert" className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">{error}</p><button type="button" onClick={reload} className="button-secondary mt-5"><RotateCw size={14} aria-hidden="true" />Try again</button></div></section>

  const name = company?.company_name || String(companyKey || '').replaceAll('-', ' ').trim()
  if (!configured || !user) return <section className="page-shell workspace-page"><div className="state-panel mx-auto max-w-xl"><span className="empty-icon mx-auto"><Building2 size={20} aria-hidden="true" /></span><p className="eyebrow mt-5">Company workspace</p><h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white">{name || 'Company'}</h1><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-600 dark:text-gray-400">Sign in to keep a private company watchlist and revisit employers across devices.</p>{configured && <Link to="/account" className="button-primary mt-6">Sign in to continue</Link>}</div></section>

  return <section className="page-shell workspace-page">
    <Link to="/companies" className="detail-back-link"><ArrowLeft size={15} aria-hidden="true" /> Back to companies</Link>
    <header className="company-profile-hero">
      <div className="company-profile-mark">{company?.employer_logo ? <img src={company.employer_logo} alt="" /> : <Building2 size={26} aria-hidden="true" />}</div>
      <div className="min-w-0 flex-1"><p className="eyebrow">Company workspace</p><h1 className="display-heading">{name || 'Company'}</h1><p className="page-lede">A focused place to revisit this employer and search listings currently indexed for it.</p></div>
      <div className="company-profile-actions"><Link to={searchHref} className="button-primary"><Search size={15} aria-hidden="true" />Search roles</Link><button type="button" onClick={toggleWatch} className="button-secondary"><Star size={15} fill={company ? 'currentColor' : 'none'} aria-hidden="true" />{company ? 'Following' : 'Follow company'}</button></div>
    </header>
    <div className="company-profile-facts">
      <section className="surface company-profile-card"><p className="eyebrow">Employer details</p><h2>What we know</h2>{company ? <><dl><div><dt>Watchlist</dt><dd>Following since {new Date(company.created_at).toLocaleDateString()}</dd></div><div><dt>Website</dt><dd>{company.employer_website ? <a href={company.employer_website} target="_blank" rel="noopener noreferrer">Visit employer website <ExternalLink size={12} aria-hidden="true" /></a> : 'Not provided by the listing source'}</dd></div></dl></> : <p>This company is not currently in your watchlist. Follow it to keep its available listing details here.</p>}</section>
      <aside className="surface company-profile-card"><p className="eyebrow">Search context</p><h2>Listings can change</h2><p>HireBoard currently uses the configured job-listings provider. Search results are not an official company careers feed and may be incomplete or out of date.</p><Link to={searchHref} className="text-link mt-3 inline-flex items-center gap-1 text-xs font-semibold">Search this employer <Search size={13} aria-hidden="true" /></Link></aside>
    </div>
  </section>
}
