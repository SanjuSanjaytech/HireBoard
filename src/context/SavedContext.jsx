import { useEffect, useRef, useState } from 'react'
import { SavedContext } from './SavedContextValue'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

function readGuestSaved() {
  try {
    const value = JSON.parse(window.localStorage.getItem('savedJobs') || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function writeGuestSaved(jobs) {
  try {
    window.localStorage.setItem('savedJobs', JSON.stringify(jobs))
    return true
  } catch {
    return false
  }
}

export function SavedProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id || null
  const [saved, setSaved] = useState(() => isSupabaseConfigured ? [] : readGuestSaved())
  const [savedOwner, setSavedOwner] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')
  const pendingIds = useRef(new Set())

  useEffect(() => {
    if (authLoading) return undefined

    let active = true
    setError('')

    if (!userId || !supabase) {
      setSaved(readGuestSaved())
      setSavedOwner(null)
      setLoading(false)
      return () => { active = false }
    }

    setSaved([])
    setSavedOwner(null)
    setLoading(true)
    supabase
      .from('saved_jobs')
      .select('job_id, job_data')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .then(({ data, error: queryError }) => {
        if (!active) return
        if (queryError) {
          setError('Your cloud-saved jobs could not be loaded. Please try again later.')
          setSaved([])
        } else {
          setSaved((data || []).map(row => row.job_data).filter(Boolean))
        }
        setSavedOwner(userId)
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setError('Your cloud-saved jobs could not be loaded. Please try again later.')
        setSaved([])
        setSavedOwner(userId)
        setLoading(false)
      })

    return () => { active = false }
  }, [authLoading, userId])

  // Don't briefly show another account's saved jobs while identity changes.
  const visibleSaved = savedOwner === userId ? saved : []
  const isLoading = authLoading || loading || (isSupabaseConfigured && savedOwner !== userId)

  const toggle = async (job) => {
    if (isLoading) throw new Error('Saved jobs are still loading. Please try again in a moment.')
    if (!job?.job_id || pendingIds.current.has(job.job_id)) return undefined
    pendingIds.current.add(job.job_id)
    const currentSaved = userId && supabase ? visibleSaved : readGuestSaved()
    const alreadySaved = currentSaved.some(item => item.job_id === job.job_id)
    const nextSaved = alreadySaved
      ? currentSaved.filter(item => item.job_id !== job.job_id)
      : [job, ...currentSaved]

    try {
      if (userId && supabase) {
        const result = alreadySaved
          ? await supabase.from('saved_jobs').delete().eq('user_id', userId).eq('job_id', job.job_id)
          : await supabase.from('saved_jobs').upsert(
              { user_id: userId, job_id: job.job_id, job_data: job },
              { onConflict: 'user_id,job_id' },
            )
        if (result.error) throw result.error
      } else if (!writeGuestSaved(nextSaved)) {
        throw new Error('Browser storage is unavailable, so this change could not be saved on this device.')
      }

      setSaved(current => {
        const base = savedOwner === userId ? current : visibleSaved
        if (alreadySaved) return base.filter(item => item.job_id !== job.job_id)
        if (base.some(item => item.job_id === job.job_id)) return base
        return [job, ...base]
      })
      setSavedOwner(userId)
      setError('')
      return !alreadySaved
    } catch (saveError) {
      setError(saveError.message || 'This job could not be saved. Please try again.')
      throw saveError
    } finally {
      pendingIds.current.delete(job.job_id)
    }
  }

  const isSaved = (id) => visibleSaved.some(job => job.job_id === id)

  const clearAll = async () => {
    if (isLoading) throw new Error('Saved jobs are still loading. Please try again in a moment.')
    if (userId && supabase) {
      const { error: deleteError } = await supabase.from('saved_jobs').delete().eq('user_id', userId)
      if (deleteError) throw deleteError
    } else if (!writeGuestSaved([])) {
      throw new Error('Browser storage is unavailable, so saved jobs could not be cleared.')
    }
    setSaved([])
    setSavedOwner(userId)
    setError('')
  }

  const reload = async () => {
    setError('')
    if (!userId || !supabase) {
      setSaved(readGuestSaved())
      setSavedOwner(null)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const { data, error: queryError } = await supabase
        .from('saved_jobs')
        .select('job_id, job_data')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (queryError) throw queryError
      setSaved((data || []).map(row => row.job_data).filter(Boolean))
      setSavedOwner(userId)
    } catch {
      setError('Your cloud-saved jobs could not be loaded. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SavedContext.Provider value={{ saved: visibleSaved, toggle, isSaved, clearAll, reload, loading: isLoading, error }}>
      {children}
    </SavedContext.Provider>
  )
}
