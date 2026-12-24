import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function Account() {
  const { user, loading, configured, signIn, signUp, signOut } = useAuth()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSignOut = async () => {
    setError('')
    try {
      await signOut()
    } catch (err) {
      setError(err.message || 'Could not sign out. Please try again.')
    }
  }

  if (loading) {
    return <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-gray-500">Checking your account…</div>
  }

  if (user) {
    return (
      <section className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-7">
          <h1 className="font-display text-2xl font-bold text-gray-900 dark:text-gray-100">Your account</h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Signed in as {user.email}</p>
          {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/saved" className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-medium">View saved jobs</Link>
            <button onClick={handleSignOut} className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300">Sign out</button>
          </div>
        </div>
      </section>
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (mode === 'signin') {
        await signIn(email, password)
        setMessage('You are signed in.')
      } else {
        const data = await signUp(email, password)
        setMessage(data.session ? 'Your account is ready.' : 'Check your email to confirm your account, then sign in.')
        if (!data.session) setMode('signin')
      }
    } catch (err) {
      setError(err.message || 'Account request failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="max-w-lg mx-auto px-4 py-16">
      <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-7">
        <h1 className="font-display text-2xl font-bold text-gray-900 dark:text-gray-100">{mode === 'signin' ? 'Sign in to HireBoard' : 'Create your HireBoard account'}</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Save jobs across devices and keep your search organized.</p>

        {!configured ? (
          <div className="mt-6 rounded-xl bg-amber-50 dark:bg-amber-900/20 p-4 text-sm text-amber-800 dark:text-amber-300">
            Accounts are not connected yet. Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> after creating the Supabase project and applying the included database migration.
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Email
              <input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm" />
            </label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Password
              <input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={event => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm" />
            </label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {message && <p role="status" className="text-sm text-green-700 dark:text-green-400">{message}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white">
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
            <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setMessage('') }} className="w-full py-2 text-sm text-brand-600 dark:text-brand-400">
              {mode === 'signin' ? 'New to HireBoard? Create an account' : 'Already have an account? Sign in'}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
