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

function RouteLoading() {
  return <div role="status" className="page-shell py-20 text-center text-sm text-gray-500">Opening your workspace…</div>
}

function NotFound() {
  return (
    <section className="page-shell py-16 text-center">
      <p className="eyebrow">Page not found</p>
      <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white">This page isn’t here.</h1>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">The link may have changed or the listing may no longer be available.</p>
      <Link to="/jobs" className="button-primary mt-5">Back to jobs</Link>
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
                <Navbar />
                <div className="app-content">
                  <main id="main-content" tabIndex="-1" className="app-main outline-none">
                    <Suspense fallback={<RouteLoading />}>
                      <Routes>
                        <Route path="/" element={<Landing />} />
                        <Route path="/jobs" element={<Jobs />} />
                        <Route path="/jobs/:id" element={<JobDetails />} />
                        <Route path="/saved" element={<SavedJobs />} />
                        <Route path="/saved-searches" element={<SavedSearches />} />
                        <Route path="/applications" element={<Applications />} />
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
