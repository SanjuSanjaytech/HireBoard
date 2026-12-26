import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from './context/ThemeContext'
import { SavedProvider } from './context/SavedContext'
import { AuthProvider } from './context/AuthContext'
import { ProfileProvider } from './context/ProfileContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'

const Landing = lazy(() => import('./pages/Landing'))
const Jobs = lazy(() => import('./pages/Jobs'))
const JobDetails = lazy(() => import('./pages/JobDetails'))
const SavedJobs = lazy(() => import('./pages/SavedJobs'))
const Account = lazy(() => import('./pages/Account'))
const SavedSearches = lazy(() => import('./pages/SavedSearches'))
const Applications = lazy(() => import('./pages/Applications'))
const Companies = lazy(() => import('./pages/Companies'))
const CompanyProfile = lazy(() => import('./pages/CompanyProfile'))

function RouteLoading() {
  return <div role="status" className="page-shell workspace-page"><div className="state-panel state-loading"><div className="state-spinner" /><span>Opening your workspace…</span></div></div>
}

function NotFound() {
  return (
    <section className="page-shell workspace-page">
      <div className="state-panel">
      <p className="eyebrow">Page not found</p>
      <h1>This page isn’t here.</h1>
      <p>The link may have changed or the listing may no longer be available.</p>
      <Link to="/jobs" className="button-primary mt-5">Back to jobs</Link>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ProfileProvider>
          <SavedProvider>
            <BrowserRouter>
              <div className="app-frame">
                <div className="app-content">
                  <Navbar />
                  <main id="main-content" tabIndex="-1" className="app-main career-main outline-none">
                    <Suspense fallback={<RouteLoading />}>
                      <Routes>
                        <Route path="/" element={<Landing />} />
                        <Route path="/jobs" element={<Jobs />} />
                        <Route path="/jobs/:id" element={<JobDetails />} />
                        <Route path="/saved" element={<SavedJobs />} />
                        <Route path="/saved-searches" element={<SavedSearches />} />
                        <Route path="/applications" element={<Applications />} />
                        <Route path="/companies" element={<Companies />} />
                        <Route path="/companies/:companyKey" element={<CompanyProfile />} />
                        <Route path="/account" element={<Account />} />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                  </main>
                  <Footer />
                </div>
              </div>
              <Toaster
                position="bottom-right"
                toastOptions={{
                  className: 'text-sm font-medium',
                  style: { borderRadius: '12px', padding: '10px 16px' },
                }}
              />
            </BrowserRouter>
          </SavedProvider>
        </ProfileProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
