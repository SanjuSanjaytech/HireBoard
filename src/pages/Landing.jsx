import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, BriefcaseBusiness, Check, Compass, Layers3, ListChecks, SearchCheck } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import { useAuth } from '../hooks/useAuth'

const steps = [
  { n: '01', icon: Compass, title: 'Explore with intent', copy: 'Search by role and location. Then narrow the results with supported job filters.' },
  { n: '02', icon: Bookmark, title: 'Keep a shortlist', copy: 'Save the roles worth another look. Signed-out saves stay in this browser.' },
  { n: '03', icon: ListChecks, title: 'Move the process forward', copy: 'Sign in to save searches and track application status with private notes.' },
]

export default function Landing() {
  const { user } = useAuth()
  return (
    <div className="animate-fade-in">
      <section className="page-shell pb-12 pt-10 sm:pb-16 sm:pt-16 lg:pb-20 lg:pt-20">
        <div className="grid items-center gap-10 xl:grid-cols-[minmax(0,1.1fr)_minmax(300px,.75fr)] xl:gap-16">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[.14em] text-brand-800 shadow-sm dark:border-brand-800 dark:bg-[#151c30] dark:text-brand-200">
              <span className="h-2 w-2 rounded-full bg-accent-500" /> A clearer way to move careers forward
            </div>
            <h1 className="mt-6 max-w-3xl text-[2.8rem] font-extrabold leading-[.99] tracking-[-.065em] text-slate-950 dark:text-white sm:text-6xl lg:text-[4.6rem]">
              Find your next role. <span className="text-brand-600 dark:text-brand-300">Keep the next step clear.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg sm:leading-8">
              HireBoard brings job discovery, your shortlist, and application progress into one focused workspace—without turning the search into another full-time job.
            </p>
            <div className="mt-8 max-w-4xl rounded-[20px] border border-slate-200 bg-white p-2 shadow-panel dark:border-slate-800 dark:bg-[#151c30] sm:p-3">
              <SearchBar />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-brand-600" aria-hidden="true" /> Browse without signing in</span>
              <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" aria-hidden="true" />
              <span>Listings are provided by JSearch and may change at the original source.</span>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <span className="text-slate-400 dark:text-slate-500">Try a search</span>
              <Link to="/jobs?q=product+designer" className="rounded underline decoration-brand-300 underline-offset-4 hover:text-brand-700 dark:hover:text-brand-300">Product designer</Link>
              <Link to="/jobs?q=software+engineer" className="rounded underline decoration-brand-300 underline-offset-4 hover:text-brand-700 dark:hover:text-brand-300">Software engineer</Link>
              <Link to="/jobs?q=data+analyst" className="rounded underline decoration-brand-300 underline-offset-4 hover:text-brand-700 dark:hover:text-brand-300">Data analyst</Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[490px] xl:mr-0">
            <div className="absolute -right-3 -top-3 h-20 w-20 rounded-3xl border border-brand-200 dark:border-brand-800" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[28px] border border-[#29354e] bg-[#111a2e] p-5 text-white shadow-float sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[.19em] text-cyan-300">A search with a point of view</p>
                  <h2 className="mt-2 text-xl font-bold tracking-[-.04em] sm:text-2xl">From “maybe” to momentum.</h2>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[.06] text-cyan-200"><BriefcaseBusiness size={18} aria-hidden="true" /></span>
              </div>
              <div className="mt-7 space-y-3">
                <div className="flex gap-3 rounded-2xl border border-white/10 bg-white/[.045] p-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-500/20 text-brand-200"><SearchCheck size={16} aria-hidden="true" /></span>
                  <div><p className="text-xs font-bold">A role that fits</p><p className="mt-1 text-[11px] leading-5 text-slate-400">Search by job title and location, then refine the list.</p></div>
                </div>
                <div className="ml-5 h-4 border-l border-dashed border-cyan-300/40" aria-hidden="true" />
                <div className="flex gap-3 rounded-2xl border border-white/10 bg-white/[.045] p-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-500/15 text-orange-200"><Layers3 size={16} aria-hidden="true" /></span>
                  <div><p className="text-xs font-bold">A shortlist you control</p><p className="mt-1 text-[11px] leading-5 text-slate-400">Keep promising listings close and compare later.</p></div>
                </div>
                <div className="ml-5 h-4 border-l border-dashed border-cyan-300/40" aria-hidden="true" />
                <div className="flex gap-3 rounded-2xl border border-cyan-200/15 bg-cyan-300/[.08] p-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cyan-200/10 text-cyan-200"><ListChecks size={16} aria-hidden="true" /></span>
                  <div><p className="text-xs font-bold">A deliberate next step</p><p className="mt-1 text-[11px] leading-5 text-slate-400">Track an application and keep your own notes.</p></div>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[10px] text-slate-400">
                <span>{user ? 'Your signed-in workspace is ready.' : 'Start browsing now. Sign in when you want sync.'}</span>
                <span className="font-bold tracking-[.18em] text-slate-500">H / B</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-[#111827]/75">
        <div className="page-shell py-12 sm:py-16">
          <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="eyebrow">A small, useful system</p><h2 className="mt-2 text-2xl font-extrabold tracking-[-.045em] text-slate-950 dark:text-white sm:text-3xl">Keep the search in motion.</h2></div>
            <p className="max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">No vanity metrics—just the tools to move from discovery to a clear next action.</p>
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            {steps.map(({ n, icon: Icon, title, copy }, index) => (
              <article key={n} className={`rounded-[20px] border p-5 sm:p-6 ${index === 1 ? 'border-brand-200 bg-brand-50/70 dark:border-brand-900 dark:bg-brand-900/10' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#151c30]'}`}>
                <div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-700 shadow-sm dark:bg-slate-900 dark:text-brand-300"><Icon size={18} aria-hidden="true" /></span><span className="text-xs font-black tracking-[.12em] text-slate-300 dark:text-slate-600">{n}</span></div>
                <h3 className="mt-5 text-sm font-extrabold text-slate-950 dark:text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{copy}</p>
              </article>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-4 rounded-[20px] bg-[#111a2e] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-cyan-300">Your workspace, your pace</p><p className="mt-1 text-sm text-slate-300">{user ? 'Jump back into your saved work or keep searching.' : 'Saved jobs work in this browser. Sign in for account-backed searches and tracking.'}</p></div>
            <Link to={user ? '/applications' : '/account'} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-extrabold text-slate-950 hover:bg-cyan-100">{user ? 'Open your tracker' : 'Set up an account'} <ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </div>
  )
}
