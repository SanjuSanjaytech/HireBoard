import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Camera, Check, CircleAlert, LogOut, RotateCw, UserRound, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { normalizeProfile, validateAvatarFile } from '../services/profileService'
import ProfileAvatar from '../components/ProfileAvatar'
import AvatarCropDialog from '../components/AvatarCropDialog'

const EMPLOYMENT_TYPES = [
  ['', 'Any employment type'],
  ['FULLTIME', 'Full-time'],
  ['PARTTIME', 'Part-time'],
  ['CONTRACTOR', 'Contract'],
  ['INTERN', 'Internship'],
]

function blankDraft(user, profile) {
  return {
    full_name: profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || '',
    headline: profile?.headline || '',
    location: profile?.location || '',
    skills: (profile?.skills || []).join(', '),
    avatar_path: profile?.avatar_path || null,
    preferences: {
      employment_type: profile?.preferences?.employment_type || '',
      remote: profile?.preferences?.remote === true,
    },
  }
}

function formFingerprint(draft) {
  return JSON.stringify({
    full_name: draft.full_name,
    headline: draft.headline,
    location: draft.location,
    skills: draft.skills,
    avatar_path: draft.avatar_path,
    preferences: draft.preferences,
  })
}

export default function Account() {
  const { user, loading: authLoading, configured, signIn, signUp, signOut } = useAuth()
  const { profile, loading: profileLoading, error: profileError, reload, save, uploadAvatar, removeAvatar: deleteAvatar } = useProfile()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')
  const [draft, setDraft] = useState(() => blankDraft(null, null))
  const [validationErrors, setValidationErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [avatarFile, setAvatarFile] = useState(null)
  const [cropFile, setCropFile] = useState(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState('')
  const lastOwner = useRef(null)

  const savedDraft = useMemo(() => blankDraft(user, profile), [profile, user])
  const dirty = Boolean(user && !profileLoading && (formFingerprint(draft) !== formFingerprint(savedDraft) || avatarFile || removeAvatar))
  const preferenceSearch = new URLSearchParams({ q: 'developer' })
  if (profile?.location) preferenceSearch.set('loc', profile.location)
  if (profile?.preferences?.employment_type) preferenceSearch.set('type', profile.preferences.employment_type)
  if (profile?.preferences?.remote) preferenceSearch.set('remote', 'true')

  useEffect(() => {
    if (!user) {
      lastOwner.current = null
      return
    }
    if (!profileLoading) {
      const ownerChanged = lastOwner.current !== user.id
      setDraft(blankDraft(user, profile))
      setValidationErrors({})
      setFormError('')
      if (ownerChanged) setSaveMessage('')
      setAvatarFile(null)
      setCropFile(null)
      setRemoveAvatar(false)
      lastOwner.current = user.id
    }
  }, [profile, profileLoading, user])

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview('')
      return undefined
    }
    const previewUrl = URL.createObjectURL(avatarFile)
    setAvatarPreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [avatarFile])

  useEffect(() => {
    if (!dirty) return undefined
    const warnOnExit = event => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnOnExit)
    return () => window.removeEventListener('beforeunload', warnOnExit)
  }, [dirty])

  const updateField = (field, value) => {
    setDraft(current => ({ ...current, [field]: value }))
    setSaveMessage('')
    setFormError('')
  }

  const selectAvatar = event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      validateAvatarFile(file)
      setCropFile(file)
      setFormError('')
      setSaveMessage('')
    } catch (error) {
      setFormError(error.message)
    }
  }

  const clearAvatar = () => {
    if (removeAvatar) {
      setRemoveAvatar(false)
      return
    }
    setAvatarFile(null)
    setRemoveAvatar(Boolean(profile?.avatar_path))
  }

  const acceptAvatarCrop = file => {
    setAvatarFile(file)
    setCropFile(null)
    setRemoveAvatar(false)
    setFormError('')
    setSaveMessage('')
  }

  const handleAuth = async event => {
    event.preventDefault()
    setBusy(true)
    setAuthError('')
    setAuthMessage('')
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password)
        setPassword('')
        setAuthMessage('You are signed in.')
      } else {
        const result = await signUp(email.trim(), password)
        setPassword('')
        setAuthMessage(result.session ? 'Your account is ready. You can now set up your profile.' : 'Check your email to confirm your account, then sign in.')
        if (!result.session) setMode('signin')
      }
    } catch (error) {
      setAuthError(error.message || 'Account request failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleProfileSave = async event => {
    event.preventDefault()
    setValidationErrors({})
    setFormError('')
    setSaveMessage('')
    let normalized
    try {
      normalized = normalizeProfile(draft)
    } catch (error) {
      const message = error.message || 'Check the profile fields and try again.'
      const field = /Name/.test(message) ? 'full_name'
        : /Headline/.test(message) ? 'headline'
          : /Location/.test(message) ? 'location'
            : /skill/i.test(message) ? 'skills'
              : /employment type/.test(message) ? 'employment_type' : 'full_name'
      setValidationErrors({ [field]: message })
      setFormError('Review the highlighted field before saving.')
      return
    }

    setSavingProfile(true)
    let uploadedPath = null
    const oldAvatarPath = profile?.avatar_path || null
    try {
      if (avatarFile) uploadedPath = await uploadAvatar(avatarFile)
      const nextAvatarPath = uploadedPath || (removeAvatar ? null : draft.avatar_path)
      const result = await save({ ...normalized, avatar_path: nextAvatarPath })
      if (oldAvatarPath && oldAvatarPath !== nextAvatarPath) {
        try {
          await deleteAvatar(oldAvatarPath)
        } catch {
          setSaveMessage('Profile saved. The previous photo could not be removed; it is no longer shown.')
        }
      }
      setDraft(blankDraft(user, result))
      setAvatarFile(null)
      setRemoveAvatar(false)
      setSaveMessage(current => current || 'Profile saved to your account.')
    } catch (error) {
      if (uploadedPath) {
        try { await deleteAvatar(uploadedPath) } catch { /* Keep the original save failure visible. */ }
      }
      setFormError(['42P01', 'PGRST204', 'PGRST205'].includes(error.code)
        ? 'Profile storage is not ready. Apply the local profile and photo migrations to your Supabase project first.'
        : error.message || 'Your profile could not be saved. Try again.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSignOut = async () => {
    if (dirty && !window.confirm('You have unsaved profile changes. Sign out and discard them?')) return
    setSigningOut(true)
    setAuthError('')
    try {
      await signOut()
    } catch (error) {
      setAuthError(error.message || 'Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  if (authLoading) return <div role="status" className="page-shell py-20 text-center text-sm text-gray-500">Checking your account…</div>

  if (!user) {
    return (
      <section className="page-shell max-w-6xl py-8 sm:py-14">
        <div className="grid overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-panel dark:border-slate-800 dark:bg-[#151c30] md:grid-cols-[0.9fr_1.1fr]">
          <div className="bg-[#111a2e] p-6 text-white sm:p-9 lg:p-11">
            <img src="/favicon.svg" alt="" aria-hidden="true" className="h-11 w-11 rounded-2xl shadow-lg shadow-brand-950/30" />
            <p className="eyebrow mt-8 !text-cyan-300">Your private workspace</p>
            <h1 className="mt-3 max-w-sm text-3xl font-extrabold leading-tight tracking-[-.05em] text-white sm:text-4xl">Your search, with the details in one place.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">Sign in to keep saved searches, application notes, and profile preferences with your account. You can still browse and save jobs on this device without signing in.</p>
            <div className="mt-8 space-y-3 border-t border-white/10 pt-6 text-sm text-slate-200">
              <p className="flex items-center gap-2"><Check size={15} className="text-cyan-300" aria-hidden="true" /> Saved searches you can return to</p>
              <p className="flex items-center gap-2"><Check size={15} className="text-cyan-300" aria-hidden="true" /> A private application tracker</p>
              <p className="flex items-center gap-2"><Check size={15} className="text-cyan-300" aria-hidden="true" /> Your profile and private photo</p>
            </div>
          </div>

          <div className="p-6 sm:p-9 lg:p-11">
            <p className="eyebrow">{mode === 'signin' ? 'Welcome back' : 'Get started'}</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-.04em] text-slate-950 dark:text-white">{mode === 'signin' ? 'Sign in to HireBoard' : 'Create your account'}</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Use your account to keep private job-search data across devices.</p>

            {!configured ? (
              <div className="mt-7 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                <p className="font-semibold">Account storage is not connected.</p>
                <p className="mt-1">A project owner needs to configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>. The public anon key is used by the browser and must be protected by Supabase row-level security.</p>
              </div>
            ) : (
              <form onSubmit={handleAuth} className="mt-7 space-y-4">
                <div>
                  <label htmlFor="account-email" className="field-label">Email address</label>
                  <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} className="field-control" />
                </div>
                <div>
                  <label htmlFor="account-password" className="field-label">Password</label>
                  <input id="account-password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={mode === 'signup' ? 8 : undefined} required value={password} onChange={event => setPassword(event.target.value)} className="field-control" />
                  {mode === 'signup' && <p className="mt-1 text-xs text-gray-500">Use at least 8 characters.</p>}
                </div>
                {authError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">{authError}</p>}
                {authMessage && <p role="status" className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-sm text-brand-900 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-100">{authMessage}</p>}
                <button type="submit" disabled={busy} className="button-primary w-full">{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight size={15} aria-hidden="true" /></button>
                <button type="button" onClick={() => { setMode(current => current === 'signin' ? 'signup' : 'signin'); setAuthError(''); setAuthMessage('') }} className="min-h-10 w-full rounded-lg px-3 text-sm font-medium text-brand-800 underline-offset-4 hover:bg-brand-50 hover:underline dark:text-brand-300 dark:hover:bg-brand-900/30">
                  {mode === 'signin' ? 'New to HireBoard? Create an account' : 'Already have an account? Sign in'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    )
  }

  const discardChanges = () => {
    setDraft(savedDraft)
    setValidationErrors({})
    setFormError('')
    setSaveMessage('')
    setAvatarFile(null)
    setCropFile(null)
    setRemoveAvatar(false)
  }

  return (
    <section className="page-shell max-w-6xl py-7 sm:py-10">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Account settings</p>
          <h1 className="mt-2 font-display text-3xl text-gray-950 dark:text-white sm:text-4xl">Your profile</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">A few useful details help keep your search preferences close.</p>
        </div>
        <button type="button" onClick={handleSignOut} disabled={signingOut} className="button-secondary self-start sm:self-auto"><LogOut size={15} aria-hidden="true" />{signingOut ? 'Signing out…' : 'Sign out'}</button>
      </div>

      {authError && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">{authError}</p>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <div className="surface p-5 sm:p-7">
          {profileLoading ? (
            <div role="status" className="space-y-3 py-6 text-sm text-gray-500"><div className="h-4 w-40 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />Loading your profile…</div>
          ) : (
            <form onSubmit={handleProfileSave} noValidate>
              <div className="mb-6 flex items-start gap-3 border-b border-gray-100 pb-5 dark:border-gray-800">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200"><UserRound size={18} aria-hidden="true" /></span>
                <div>
                  <h2 className="font-semibold text-gray-950 dark:text-white">Profile details</h2>
                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">Only you can read and update these fields.</p>
                </div>
              </div>

              {profileError && <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"><p role="alert">{profileError}</p><button type="button" onClick={reload} className="button-secondary min-h-9 shrink-0 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}

              <div className="mb-7 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:flex-row sm:items-center sm:p-5">
                <ProfileAvatar
                  src={avatarPreview || (removeAvatar ? null : profile?.avatar_url)}
                  name={draft.full_name || user.email}
                  className="h-20 w-20 text-lg"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">Profile photo</h3>
                  <p className="mt-1 max-w-xl text-xs leading-5 text-slate-600 dark:text-slate-400">Add a clear photo so your private workspace feels like yours. JPG, PNG, WebP, or AVIF up to 5 MB. Stored privately with your account.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <label htmlFor="profile-photo" className="button-secondary min-h-9 cursor-pointer px-3 text-xs">
                      <Camera size={14} aria-hidden="true" /> {avatarFile ? 'Choose a different photo' : 'Upload a photo'}
                    </label>
                    <input id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={selectAvatar} className="sr-only" />
                    {(profile?.avatar_path || avatarFile || removeAvatar) && (
                      <button type="button" onClick={clearAvatar} className="button-secondary min-h-9 px-3 text-xs">
                        {removeAvatar ? <><X size={14} aria-hidden="true" /> Keep current photo</> : 'Remove photo'}
                      </button>
                    )}
                  </div>
                  {avatarFile && <p className="mt-2 truncate text-xs font-medium text-slate-600 dark:text-slate-400">Selected: {avatarFile.name}</p>}
                  {removeAvatar && <p className="mt-2 text-xs font-semibold text-amber-800 dark:text-amber-300">Photo will be removed when you save the profile.</p>}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-name" className="field-label">Name <span aria-hidden="true">*</span></label>
                  <input id="profile-name" autoComplete="name" required maxLength={100} value={draft.full_name} onChange={event => updateField('full_name', event.target.value)} aria-invalid={Boolean(validationErrors.full_name)} aria-describedby={validationErrors.full_name ? 'profile-name-error' : undefined} className="field-control" />
                  {validationErrors.full_name && <p id="profile-name-error" className="mt-1.5 text-xs text-red-700 dark:text-red-300">{validationErrors.full_name}</p>}
                </div>
                <div>
                  <label htmlFor="profile-location" className="field-label">Location</label>
                  <input id="profile-location" autoComplete="address-level2" maxLength={120} placeholder="City, region, or country" value={draft.location} onChange={event => updateField('location', event.target.value)} aria-invalid={Boolean(validationErrors.location)} aria-describedby={validationErrors.location ? 'profile-location-error' : undefined} className="field-control" />
                  {validationErrors.location && <p id="profile-location-error" className="mt-1.5 text-xs text-red-700 dark:text-red-300">{validationErrors.location}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-headline" className="field-label">Headline</label>
                  <input id="profile-headline" maxLength={160} placeholder="The kind of work you do or want to do" value={draft.headline} onChange={event => updateField('headline', event.target.value)} aria-invalid={Boolean(validationErrors.headline)} aria-describedby={validationErrors.headline ? 'profile-headline-error' : undefined} className="field-control" />
                  {validationErrors.headline && <p id="profile-headline-error" className="mt-1.5 text-xs text-red-700 dark:text-red-300">{validationErrors.headline}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-skills" className="field-label">Skills</label>
                  <textarea id="profile-skills" rows={3} maxLength={900} placeholder="For example: React, accessibility, product design" value={draft.skills} onChange={event => updateField('skills', event.target.value)} aria-invalid={Boolean(validationErrors.skills)} aria-describedby={validationErrors.skills ? 'profile-skills-error' : 'profile-skills-hint'} className="field-control resize-y" />
                  <p id={validationErrors.skills ? 'profile-skills-error' : 'profile-skills-hint'} className={`mt-1.5 text-xs ${validationErrors.skills ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`}>{validationErrors.skills || 'Separate skills with commas or new lines. Up to 20 skills, 40 characters each.'}</p>
                </div>
              </div>

              <fieldset className="mt-7 border-t border-gray-100 pt-6 dark:border-gray-800">
                <legend className="font-semibold text-gray-950 dark:text-white">Job preferences</legend>
                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">These use the same filters available in job search.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:items-end">
                  <div>
                    <label htmlFor="profile-employment-type" className="field-label">Employment type</label>
                    <select id="profile-employment-type" value={draft.preferences.employment_type} onChange={event => updateField('preferences', { ...draft.preferences, employment_type: event.target.value })} aria-invalid={Boolean(validationErrors.employment_type)} className="field-control">
                      {EMPLOYMENT_TYPES.map(([value, label]) => <option key={value || 'any'} value={value}>{label}</option>)}
                    </select>
                    {validationErrors.employment_type && <p className="mt-1.5 text-xs text-red-700 dark:text-red-300">{validationErrors.employment_type}</p>}
                  </div>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-gray-200 px-3.5 text-sm font-medium text-gray-700 dark:border-gray-700 dark:text-gray-200">
                    <input type="checkbox" checked={draft.preferences.remote} onChange={event => updateField('preferences', { ...draft.preferences, remote: event.target.checked })} className="h-4 w-4 accent-brand-700" />
                    Prefer remote roles
                  </label>
                </div>
              </fieldset>

              {formError && <p role="alert" className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"><CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{formError}</p>}
              {saveMessage && <p role="status" className="mt-6 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-sm text-brand-900 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-100"><Check size={16} aria-hidden="true" />{saveMessage}</p>}
              {dirty && <p className="mt-5 text-xs font-medium text-amber-800 dark:text-amber-300">You have unsaved changes.</p>}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-5 dark:border-gray-800">
                <button type="submit" disabled={savingProfile || profileLoading || !dirty} className="button-primary">{savingProfile ? 'Saving profile…' : 'Save profile'} <Check size={15} aria-hidden="true" /></button>
                {dirty && <button type="button" onClick={discardChanges} disabled={savingProfile} className="button-secondary">Discard changes</button>}
              </div>
            </form>
          )}
        </div>

        <aside className="space-y-4">
          <div className="surface p-5">
            <p className="eyebrow">Signed in as</p>
            <p className="mt-2 break-all text-sm font-medium text-gray-900 dark:text-gray-100">{user.email}</p>
            <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">Your profile, saved searches, saved jobs, and application notes belong to this account.</p>
          </div>
          <div className="surface p-5">
            <p className="font-semibold text-gray-900 dark:text-gray-100">Your workspace</p>
            <div className="mt-3 space-y-1">
              <Link to="/saved" className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-brand-300">Saved jobs <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/saved-searches" className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-brand-300">Saved searches <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/applications" className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-brand-300">Application tracker <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to={`/jobs?${preferenceSearch.toString()}`} className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm font-semibold text-brand-800 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30">Search with my preferences <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
          </div>
        </aside>
      </div>
      {cropFile && <AvatarCropDialog file={cropFile} onCancel={() => setCropFile(null)} onApply={acceptAvatarCrop} />}
    </section>
  )
}
