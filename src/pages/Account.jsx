import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Camera, Check, CircleAlert, Download, FileText, Github, Link2, LogOut, MapPin, Plus, RotateCw, Target, Trash2, UserRound, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { normalizeProfile, validateAvatarFile } from '../services/profileService'
import ProfileAvatar from '../components/ProfileAvatar'
import BrandMark from '../components/BrandMark'
import AvatarCropDialog from '../components/AvatarCropDialog'
import { useCareerLibrary } from '../hooks/useCareerLibrary'
import { validateResumeFile } from '../services/careerService'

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
    summary: profile?.summary || '',
    skills: profile?.skills || [],
    target_roles: profile?.target_roles || [],
    experience_years: profile?.experience_years ?? '',
    linkedin_url: profile?.linkedin_url || '',
    portfolio_url: profile?.portfolio_url || '',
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
    summary: draft.summary,
    skills: draft.skills,
    target_roles: draft.target_roles,
    experience_years: draft.experience_years,
    linkedin_url: draft.linkedin_url,
    portfolio_url: draft.portfolio_url,
    avatar_path: draft.avatar_path,
    preferences: draft.preferences,
  })
}

export default function Account() {
  const [searchParams] = useSearchParams()
  const { user, loading: authLoading, configured, signIn, signUp, signInWithOAuth, signOut } = useAuth()
  const { profile, loading: profileLoading, error: profileError, reload, save, uploadAvatar, removeAvatar: deleteAvatar } = useProfile()
  const { resumes, loading: careerLoading, error: careerError, reload: reloadCareer, uploadResume, openResume, deleteResume } = useCareerLibrary()
  const [mode, setMode] = useState(() => searchParams.get('mode') === 'signup' ? 'signup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [oauthProvider, setOauthProvider] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')
  const [oauthError, setOauthError] = useState('')
  const [draft, setDraft] = useState(() => blankDraft(null, null))
  const [skillInput, setSkillInput] = useState('')
  const [targetRoleInput, setTargetRoleInput] = useState('')
  const [validationErrors, setValidationErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [avatarFile, setAvatarFile] = useState(null)
  const [cropFile, setCropFile] = useState(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [resumeName, setResumeName] = useState('')
  const [resumeError, setResumeError] = useState('')
  const [resumeBusy, setResumeBusy] = useState(false)
  const lastOwner = useRef(null)

  const savedDraft = useMemo(() => blankDraft(user, profile), [profile, user])
  const dirty = Boolean(user && !profileLoading && (formFingerprint(draft) !== formFingerprint(savedDraft) || avatarFile || removeAvatar || skillInput.trim() || targetRoleInput.trim()))
  const completionItems = [
    { label: 'Profile photo', complete: Boolean(profile?.avatar_path && !removeAvatar || avatarFile) },
    { label: 'Professional headline', complete: Boolean(draft.headline.trim()) },
    { label: 'Location', complete: Boolean(draft.location.trim()) },
    { label: 'Career summary', complete: Boolean(draft.summary.trim()) },
    { label: 'At least one skill', complete: draft.skills.length > 0 },
    { label: 'A target role', complete: draft.target_roles.length > 0 },
    { label: 'Experience level', complete: draft.experience_years !== '' },
    { label: 'Professional link', complete: Boolean(draft.linkedin_url.trim() || draft.portfolio_url.trim()) },
  ]
  const completionPercent = Math.round(completionItems.filter(item => item.complete).length / completionItems.length * 100)
  const preferenceSearch = new URLSearchParams({ q: profile?.target_roles?.[0] || profile?.headline || 'developer' })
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
      setSkillInput('')
      setTargetRoleInput('')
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
    setValidationErrors(current => current[field] ? { ...current, [field]: '' } : current)
  }

  const updateListInput = (field, setInput, value) => {
    setInput(value)
    setValidationErrors(current => current[field] ? { ...current, [field]: '' } : current)
    setSaveMessage('')
    setFormError('')
  }

  const addListItem = (field, value, setInput, limit, maxLength) => {
    const item = value.trim()
    if (!item) return
    const list = draft[field]
    const noun = field === 'skills' ? 'skill' : 'target role'
    const listName = field === 'skills' ? 'skills' : 'target roles'
    if (item.length > maxLength) {
      setValidationErrors(current => ({ ...current, [field]: `Each ${noun} must be ${maxLength} characters or fewer.` }))
      return
    }
    if (list.some(existing => existing.toLowerCase() === item.toLowerCase())) {
      setInput('')
      return
    }
    if (list.length >= limit) {
      setValidationErrors(current => ({ ...current, [field]: `Choose up to ${limit} ${listName}.` }))
      return
    }
    updateField(field, [...list, item])
    setValidationErrors(current => ({ ...current, [field]: '' }))
    setInput('')
  }

  const removeListItem = (field, value) => {
    updateField(field, draft[field].filter(item => item !== value))
    setValidationErrors(current => ({ ...current, [field]: '' }))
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

  const handleOAuth = async provider => {
    if (busy || oauthProvider) return
    setOauthProvider(provider)
    setOauthError('')
    setAuthMessage('')
    try {
      await signInWithOAuth(provider)
    } catch (error) {
      const providerName = provider === 'google' ? 'Google' : 'GitHub'
      const message = error?.message || 'Please try again.'
      setOauthError(/provider.*(disabled|not enabled)|unsupported provider/i.test(message)
        ? `${providerName} sign-in is not enabled for this HireBoard project yet.`
        : `${providerName} sign-in could not start. ${message}`)
    } finally {
      setOauthProvider('')
    }
  }

  const handleProfileSave = async event => {
    event.preventDefault()
    setValidationErrors({})
    setFormError('')
    setSaveMessage('')
    let normalized
    try {
      const withPendingChips = {
        ...draft,
        skills: [...draft.skills, ...(skillInput.trim() ? [skillInput.trim()] : [])],
        target_roles: [...draft.target_roles, ...(targetRoleInput.trim() ? [targetRoleInput.trim()] : [])],
      }
      normalized = normalizeProfile(withPendingChips)
    } catch (error) {
      const message = error.message || 'Check the profile fields and try again.'
      const field = /Name/.test(message) ? 'full_name'
        : /Headline/.test(message) ? 'headline'
          : /Location/.test(message) ? 'location'
            : /summary/i.test(message) ? 'summary'
              : /target role/i.test(message) ? 'target_roles'
                : /skill/i.test(message) ? 'skills'
                  : /experience/i.test(message) ? 'experience_years'
                    : /linkedin/i.test(message) ? 'linkedin_url'
                      : /portfolio/i.test(message) ? 'portfolio_url'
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
      setSkillInput('')
      setTargetRoleInput('')
      setAvatarFile(null)
      setRemoveAvatar(false)
      setSaveMessage(current => current || 'Profile saved to your account.')
    } catch (error) {
      if (uploadedPath) {
        try { await deleteAvatar(uploadedPath) } catch { /* Keep the original save failure visible. */ }
      }
      setFormError(['42P01', 'PGRST204', 'PGRST205'].includes(error.code)
        ? 'Profile storage is not ready. Apply the local profile, career-details, and photo migrations to your Supabase project first.'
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

  const selectResume = event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      validateResumeFile(file)
      setResumeFile(file)
      setResumeName(file.name.replace(/\.pdf$/i, '').slice(0, 120))
      setResumeError('')
    } catch (error) {
      setResumeFile(null)
      setResumeError(error.message)
    }
  }

  const saveResume = async event => {
    event.preventDefault()
    if (!resumeFile) return
    setResumeBusy(true)
    setResumeError('')
    try {
      await uploadResume(resumeFile, resumeName)
      setResumeFile(null)
      setResumeName('')
      setResumeError('Resume uploaded to your private career vault.')
    } catch (error) {
      setResumeError(error.message || 'Resume could not be uploaded.')
    } finally {
      setResumeBusy(false)
    }
  }

  const downloadResume = async resume => {
    const tab = window.open('', '_blank')
    try {
      const url = await openResume(resume.id)
      if (!url) throw new Error('A private download link could not be created.')
      if (tab) {
        tab.opener = null
        tab.location.href = url
      } else {
        window.location.assign(url)
      }
    } catch (error) {
      tab?.close()
      setResumeError(error.message || 'Resume could not be opened.')
    }
  }

  const removeResume = async resume => {
    if (!window.confirm(`Delete “${resume.name}” from your private resume vault?`)) return
    setResumeBusy(true)
    try {
      await deleteResume(resume.id)
      setResumeError('Resume deleted from your private vault.')
    } catch (error) {
      setResumeError(error.message || 'Resume could not be deleted.')
    } finally {
      setResumeBusy(false)
    }
  }

  if (authLoading) return <div role="status" className="page-shell workspace-page"><div className="state-panel state-loading"><div className="state-spinner" /><span>Checking your account…</span></div></div>

  if (!user) {
    return (
      <section className="page-shell workspace-page">
        <div className="account-auth-panel">
          <div className="account-auth-story">
            <BrandMark className="brand-symbol h-11 w-11 rounded-2xl" />
            <p className="eyebrow mt-8 !text-cyan-300">Your private workspace</p>
            <h1 className="mt-3 max-w-sm text-3xl font-extrabold leading-tight tracking-[-.05em] text-white sm:text-4xl">Your search, with the details in one place.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">Browse and save jobs without an account, or sign in to keep new saved jobs, searches, application notes, company watchlists, and profile details with you across devices. Guest bookmarks stay in this browser and aren’t copied automatically.</p>
            <div className="mt-8 space-y-3 border-t border-white/10 pt-6 text-sm text-slate-200">
              <p className="flex items-center gap-2"><Check size={15} className="text-cyan-300" aria-hidden="true" /> Saved searches you can return to</p>
              <p className="flex items-center gap-2"><Check size={15} className="text-cyan-300" aria-hidden="true" /> A private application tracker</p>
              <p className="flex items-center gap-2"><Check size={15} className="text-cyan-300" aria-hidden="true" /> Your profile and private photo</p>
            </div>
          </div>

          <div className="account-auth-form">
            <p className="eyebrow">{mode === 'signin' ? 'Welcome back' : 'Get started'}</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-.04em] text-slate-950 dark:text-white">{mode === 'signin' ? 'Sign in to HireBoard' : 'Create your account'}</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Use your account to keep private job-search data across devices.</p>

            {!configured ? (
              <div className="mt-7 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                <p className="font-semibold">Account storage is not connected.</p>
                <p className="mt-1">A project owner needs to configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>. The public anon key is used by the browser and must be protected by Supabase row-level security.</p>
              </div>
            ) : (
              <>
                <div className="account-oauth-options mt-6" aria-label="Other sign-in options">
                  <button type="button" onClick={() => handleOAuth('google')} disabled={busy || Boolean(oauthProvider)} className="account-oauth-button">
                    <span className="account-google-g" aria-hidden="true">G</span>
                    {oauthProvider === 'google' ? 'Connecting…' : 'Continue with Google'}
                  </button>
                  <button type="button" onClick={() => handleOAuth('github')} disabled={busy || Boolean(oauthProvider)} className="account-oauth-button">
                    <Github size={18} aria-hidden="true" />
                    {oauthProvider === 'github' ? 'Connecting…' : 'Continue with GitHub'}
                  </button>
                </div>
                {oauthError && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">{oauthError}</p>}
                <div className="account-auth-divider"><span>or use your email</span></div>
                <form onSubmit={handleAuth} className="space-y-4">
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
              </>
            )}
          </div>
        </div>
      </section>
    )
  }

  const discardChanges = () => {
    setDraft(savedDraft)
    setSkillInput('')
    setTargetRoleInput('')
    setValidationErrors({})
    setFormError('')
    setSaveMessage('')
    setAvatarFile(null)
    setCropFile(null)
    setRemoveAvatar(false)
  }

  return (
    <section className="page-shell workspace-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow"><UserRound size={13} aria-hidden="true" /> Account settings</p>
          <h1 className="display-heading">Your profile</h1>
          <p className="page-lede">Your details and preferences, kept private to your account.</p>
        </div>
        <button type="button" onClick={handleSignOut} disabled={signingOut} className="button-secondary self-start sm:self-auto"><LogOut size={15} aria-hidden="true" />{signingOut ? 'Signing out…' : 'Sign out'}</button>
      </header>

      {authError && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">{authError}</p>}

      <div className="account-layout">
        <div className="surface profile-editor-panel">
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

              <fieldset id="profile-basics" className="grid gap-4 border-0 p-0 sm:grid-cols-2">
                <legend className="mb-4 text-sm font-bold text-gray-950 dark:text-white sm:col-span-2">Your introduction</legend>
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
                  <label htmlFor="profile-summary" className="field-label">Professional summary</label>
                  <textarea id="profile-summary" rows={5} maxLength={1200} placeholder="What do you do well? What kind of problems do you like solving?" value={draft.summary} onChange={event => updateField('summary', event.target.value)} aria-invalid={Boolean(validationErrors.summary)} aria-describedby={validationErrors.summary ? 'profile-summary-error' : 'profile-summary-hint'} className="field-control resize-y" />
                  <p id={validationErrors.summary ? 'profile-summary-error' : 'profile-summary-hint'} className={`mt-1.5 text-xs ${validationErrors.summary ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`}>{validationErrors.summary || `${draft.summary.length} / 1,200 characters`}</p>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-experience" className="field-label">Years of experience</label>
                  <input id="profile-experience" type="number" min="0" max="60" step="1" inputMode="numeric" placeholder="Leave blank if you prefer" value={draft.experience_years} onChange={event => updateField('experience_years', event.target.value)} aria-invalid={Boolean(validationErrors.experience_years)} aria-describedby={validationErrors.experience_years ? 'profile-experience-error' : 'profile-experience-hint'} className="field-control max-w-48" />
                  <p id={validationErrors.experience_years ? 'profile-experience-error' : 'profile-experience-hint'} className={`mt-1.5 text-xs ${validationErrors.experience_years ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`}>{validationErrors.experience_years || 'Optional context for your private career profile.'}</p>
                </div>
              </fieldset>

              <fieldset id="profile-career" className="mt-7 grid gap-5 border-t border-gray-100 pt-6 dark:border-gray-800 sm:grid-cols-2">
                <legend className="mb-[-0.75rem] px-0 text-sm font-bold text-gray-950 dark:text-white sm:col-span-2">Career focus</legend>
                <div>
                  <label htmlFor="profile-skill-input" className="field-label">Skills</label>
                  <div className="flex gap-2">
                    <input id="profile-skill-input" maxLength={80} placeholder="Add a skill, e.g. React" value={skillInput} onChange={event => updateListInput('skills', setSkillInput, event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addListItem('skills', skillInput, setSkillInput, 20, 40) } }} aria-invalid={Boolean(validationErrors.skills)} aria-describedby={validationErrors.skills ? 'profile-skills-error' : 'profile-skills-hint'} className="field-control min-w-0 flex-1" />
                    <button type="button" onClick={() => addListItem('skills', skillInput, setSkillInput, 20, 40)} className="button-secondary shrink-0 px-3" aria-label="Add skill"><Plus size={16} aria-hidden="true" /> Add</button>
                  </div>
                  <p id={validationErrors.skills ? 'profile-skills-error' : 'profile-skills-hint'} className={`mt-1.5 text-xs ${validationErrors.skills ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`}>{validationErrors.skills || `${draft.skills.length} of 20 skills. Press Enter or choose Add.`}</p>
                  <div role="list" aria-label="Profile skills" className="mt-3 flex flex-wrap gap-2">
                    {draft.skills.map(skill => <span role="listitem" key={skill} className="profile-chip"><span>{skill}</span><button type="button" onClick={() => removeListItem('skills', skill)} aria-label={`Remove ${skill} skill`}><X size={13} aria-hidden="true" /></button></span>)}
                  </div>
                </div>
                <div>
                  <label htmlFor="profile-target-role" className="field-label">Roles you’re interested in</label>
                  <div className="flex gap-2">
                    <input id="profile-target-role" maxLength={80} placeholder="Add a target role" value={targetRoleInput} onChange={event => updateListInput('target_roles', setTargetRoleInput, event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addListItem('target_roles', targetRoleInput, setTargetRoleInput, 6, 80) } }} aria-invalid={Boolean(validationErrors.target_roles)} aria-describedby={validationErrors.target_roles ? 'profile-roles-error' : 'profile-roles-hint'} className="field-control min-w-0 flex-1" />
                    <button type="button" onClick={() => addListItem('target_roles', targetRoleInput, setTargetRoleInput, 6, 80)} className="button-secondary shrink-0 px-3" aria-label="Add target role"><Plus size={16} aria-hidden="true" /> Add</button>
                  </div>
                  <p id={validationErrors.target_roles ? 'profile-roles-error' : 'profile-roles-hint'} className={`mt-1.5 text-xs ${validationErrors.target_roles ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`}>{validationErrors.target_roles || `${draft.target_roles.length} of 6 roles. Your first role powers the search shortcut.`}</p>
                  <div role="list" aria-label="Target roles" className="mt-3 flex flex-wrap gap-2">
                    {draft.target_roles.map(role => <span role="listitem" key={role} className="profile-chip"><span>{role}</span><button type="button" onClick={() => removeListItem('target_roles', role)} aria-label={`Remove ${role} target role`}><X size={13} aria-hidden="true" /></button></span>)}
                  </div>
                </div>
              </fieldset>

              <fieldset id="profile-links" className="mt-7 grid gap-4 border-t border-gray-100 pt-6 dark:border-gray-800 sm:grid-cols-2">
                <legend className="mb-[-0.75rem] px-0 text-sm font-bold text-gray-950 dark:text-white sm:col-span-2">Professional links</legend>
                <div>
                  <label htmlFor="profile-linkedin" className="field-label">LinkedIn profile</label>
                  <input id="profile-linkedin" type="url" inputMode="url" autoComplete="url" maxLength={2048} placeholder="https://www.linkedin.com/in/your-name" value={draft.linkedin_url} onChange={event => updateField('linkedin_url', event.target.value)} aria-invalid={Boolean(validationErrors.linkedin_url)} aria-describedby={validationErrors.linkedin_url ? 'profile-linkedin-error' : 'profile-linkedin-hint'} className="field-control" />
                  <p id={validationErrors.linkedin_url ? 'profile-linkedin-error' : 'profile-linkedin-hint'} className={`mt-1.5 text-xs ${validationErrors.linkedin_url ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`}>{validationErrors.linkedin_url || 'Use a secure linkedin.com link.'}</p>
                </div>
                <div>
                  <label htmlFor="profile-portfolio" className="field-label">Portfolio or personal site</label>
                  <input id="profile-portfolio" type="url" inputMode="url" autoComplete="url" maxLength={2048} placeholder="https://your-portfolio.com" value={draft.portfolio_url} onChange={event => updateField('portfolio_url', event.target.value)} aria-invalid={Boolean(validationErrors.portfolio_url)} aria-describedby={validationErrors.portfolio_url ? 'profile-portfolio-error' : 'profile-portfolio-hint'} className="field-control" />
                  <p id={validationErrors.portfolio_url ? 'profile-portfolio-error' : 'profile-portfolio-hint'} className={`mt-1.5 text-xs ${validationErrors.portfolio_url ? 'text-red-700 dark:text-red-300' : 'text-gray-500 dark:text-gray-400'}`}>{validationErrors.portfolio_url || 'Only HTTPS links are accepted.'}</p>
                </div>
              </fieldset>

              <fieldset id="profile-preferences" className="mt-7 border-t border-gray-100 pt-6 dark:border-gray-800">
                <legend className="text-sm font-bold text-gray-950 dark:text-white">Job preferences</legend>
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

        <aside className="account-sidebar">
          <div className="surface profile-progress-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Profile strength</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-gray-950 dark:text-white">{completionPercent}%</p>
              </div>
              <span className="profile-progress-icon"><Target size={18} aria-hidden="true" /></span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800" role="progressbar" aria-label="Profile completeness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completionPercent}>
              <span className="block h-full rounded-full bg-brand-600 transition-[width]" style={{ width: `${completionPercent}%` }} />
            </div>
            <p className="mt-3 text-xs leading-5 text-gray-600 dark:text-gray-400">A few details make it easier to keep your search focused. This score is private and never shown to employers.</p>
            {completionPercent < 100 && <ul className="profile-next-steps mt-3" aria-label="Suggested profile improvements">
              {completionItems.filter(item => !item.complete).slice(0, 3).map(item => <li key={item.label}><span aria-hidden="true">+</span>{item.label}</li>)}
            </ul>}
            {completionPercent === 100 && <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-brand-800 dark:text-brand-200"><Check size={14} aria-hidden="true" /> Your profile is complete.</p>}
          </div>

          <div className="surface profile-preview-card">
            <p className="eyebrow">Private profile preview</p>
            <div className="mt-4 flex items-center gap-3">
              <ProfileAvatar src={avatarPreview || (removeAvatar ? null : profile?.avatar_url)} name={draft.full_name || user.email} className="h-12 w-12" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-gray-950 dark:text-white">{draft.full_name || 'Your name'}</p>
                <p className="mt-0.5 truncate text-xs text-gray-600 dark:text-gray-400">{draft.headline || 'Add a professional headline'}</p>
              </div>
            </div>
            {(draft.location || draft.experience_years !== '') && <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
              {draft.location && <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden="true" />{draft.location}</span>}
              {draft.experience_years !== '' && <span>{draft.experience_years} years’ experience</span>}
            </p>}
            {draft.summary && <p className="profile-preview-summary mt-3">{draft.summary}</p>}
            {draft.target_roles.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{draft.target_roles.slice(0, 3).map(role => <span key={role} className="profile-preview-tag">{role}</span>)}</div>}
            {draft.skills.length > 0 && <p className="mt-3 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">Skills · {draft.skills.slice(0, 5).join(' · ')}</p>}
            {(draft.linkedin_url || draft.portfolio_url) && <p className="mt-3 flex items-center gap-1.5 truncate text-xs text-brand-800 dark:text-brand-200"><Link2 size={13} aria-hidden="true" /> Professional links included in your saved profile</p>}
            {dirty && <p className="mt-3 text-[11px] font-semibold text-amber-800 dark:text-amber-300">Preview includes unsaved changes</p>}
          </div>

          <div className="surface account-summary-card">
            <p className="eyebrow">Signed in as</p>
            <p className="mt-2 break-all text-sm font-medium text-gray-900 dark:text-gray-100">{user.email}</p>
            <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">Your profile, saved searches, saved jobs, and application notes belong to this account.</p>
          </div>
          <div className="surface account-shortcuts-card">
            <p className="font-semibold text-gray-900 dark:text-gray-100">Your workspace</p>
            <div className="mt-3 space-y-1">
              <Link to="/saved" className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-brand-300">Saved jobs <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/saved-searches" className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-brand-300">Saved searches <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/applications" className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-brand-300">Application tracker <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/companies" className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-800 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-brand-300">Company watchlist <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to={`/jobs?${preferenceSearch.toString()}`} className="flex min-h-10 items-center justify-between rounded-lg px-2 text-sm font-semibold text-brand-800 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30">Find roles that fit me <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
          </div>
        </aside>
      </div>

      <section aria-labelledby="resume-library-heading" className="surface resume-library-card">
        <div className="resume-library-intro">
          <span className="profile-progress-icon"><FileText size={18} aria-hidden="true" /></span>
          <div><p className="eyebrow">Private career library</p><h2 id="resume-library-heading">Resume library</h2><p>Keep a few PDF versions ready for applications. Files are private to your account; HireBoard does not send them to employers.</p></div>
        </div>
        {careerError && <div className="resume-library-error"><p role="alert">{careerError}</p><button type="button" onClick={reloadCareer} className="button-secondary min-h-9 px-3 text-xs"><RotateCw size={13} aria-hidden="true" />Try again</button></div>}
        {resumeError && <p role={resumeError.startsWith('Resume ') ? 'status' : 'alert'} className={`mt-4 rounded-xl border px-3 py-2.5 text-sm ${resumeError.startsWith('Resume ') ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100' : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200'}`}>{resumeError}</p>}
        <form onSubmit={saveResume} className="resume-upload-form">
          <div className="min-w-0 flex-1"><label htmlFor="resume-file" className="field-label">PDF resume · up to 10 MB</label><input id="resume-file" type="file" accept="application/pdf,.pdf" onChange={selectResume} className="field-control file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold dark:file:bg-slate-800" /></div>
          <div className="min-w-0 flex-1"><label htmlFor="resume-name" className="field-label">Library label</label><input id="resume-name" required maxLength={120} value={resumeName} onChange={event => setResumeName(event.target.value)} placeholder="e.g. Frontend roles — 2026" className="field-control" /></div>
          <button type="submit" disabled={!resumeFile || resumeBusy || careerLoading} className="button-primary min-h-11 shrink-0">{resumeBusy ? 'Uploading…' : 'Add resume'} <Plus size={15} aria-hidden="true" /></button>
        </form>
        {careerLoading ? <div role="status" className="resume-library-empty">Loading your private files…</div> : resumes.length ? <ul className="resume-library-list">{resumes.map(resume => <li key={resume.id}>
          <span className="resume-library-file"><FileText size={17} aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="truncate font-semibold text-slate-900 dark:text-white">{resume.name}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">PDF · {Math.max(1, Math.round(resume.size_bytes / 1024))} KB · Added {new Date(resume.created_at).toLocaleDateString()}</p></div>
          <button type="button" disabled={resumeBusy} onClick={() => downloadResume(resume)} aria-label={`Download ${resume.name}`} className="button-secondary min-h-9 px-3 text-xs"><Download size={14} aria-hidden="true" />Download</button>
          <button type="button" disabled={resumeBusy} onClick={() => removeResume(resume)} aria-label={`Delete ${resume.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-700 disabled:opacity-50 dark:border-gray-700 dark:hover:border-red-900 dark:hover:text-red-300"><Trash2 size={14} aria-hidden="true" /></button>
        </li>)}</ul> : <p className="resume-library-empty">No resumes saved yet. Add one here when you want to keep a private copy ready.</p>}
      </section>
      {cropFile && <AvatarCropDialog file={cropFile} onCancel={() => setCropFile(null)} onApply={acceptAvatarCrop} />}
    </section>
  )
}
