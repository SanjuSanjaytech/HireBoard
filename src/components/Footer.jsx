import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import BrandMark from './BrandMark'

export default function Footer() {
  return (
    <footer className="footer-shell mt-auto">
      <div className="page-shell">
        <Link to="/" className="footer-brand inline-flex items-center gap-2">
          <BrandMark className="brand-symbol h-7 w-7 rounded-[9px]" />
          <span className="footer-brand-lockup">hireboard<small>CAREER STUDIO</small></span>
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
