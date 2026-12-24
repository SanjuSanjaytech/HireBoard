import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-[#10172a]/70">
      <div className="page-shell flex flex-col gap-3 py-5 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/" className="inline-flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
          <img src="/favicon.svg" alt="" aria-hidden="true" className="h-5 w-5 rounded-[6px]" /> HireBoard
          <span className="font-normal text-slate-400 dark:text-slate-500">· a workspace for your next move</span>
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>Job listings may change at their original source.</span>
          <a href="https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-brand-700 dark:text-slate-300 dark:hover:text-brand-300">About JSearch <ArrowUpRight size={12} aria-hidden="true" /></a>
        </div>
      </div>
    </footer>
  )
}
