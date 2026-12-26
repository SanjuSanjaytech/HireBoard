import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { supabase } from '../lib/supabase'
import { createUserDataService } from '../services/userDataService'

export function useApplications() {
  const { user, loading: authLoading, configured } = useAuth()
  const userId = user?.id || null
  const service = useMemo(() => createUserDataService(supabase), [])
  const [items, setItems] = useState([])
  const [loadedOwner, setLoadedOwner] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const requestVersion = useRef(0)

  useEffect(() => {
    if (authLoading) return undefined

    const version = ++requestVersion.current
    setError('')
    if (!userId) {
      setItems([])
      setLoadedOwner(null)
      setLoading(false)
      return undefined
    }

    setItems([])
    setLoadedOwner(null)
    setLoading(true)
    service.listApplications(userId)
      .then(data => {
        if (requestVersion.current !== version) return
        setItems(data || [])
        setLoadedOwner(userId)
        setLoading(false)
      })
      .catch(loadError => {
        if (requestVersion.current !== version) return
        setError(['42P01', 'PGRST204', 'PGRST205'].includes(loadError.code)
          ? 'Tracker storage is not ready. Apply the local saved-search and application migration to the Supabase project.'
          : 'Applications could not be loaded. Try again.')
        setItems([])
        setLoadedOwner(userId)
        setLoading(false)
      })

    return () => {
      if (requestVersion.current === version) requestVersion.current += 1
    }
  }, [authLoading, service, userId])

  const visibleItems = useMemo(
    () => loadedOwner === userId ? items : [],
    [items, loadedOwner, userId],
  )
  const isLoading = authLoading || Boolean(userId && (loading || loadedOwner !== userId))

  const reload = useCallback(async () => {
    if (!userId) return
    const version = ++requestVersion.current
    setLoading(true)
    setError('')
    try {
      const data = await service.listApplications(userId)
      if (requestVersion.current !== version) return
      setItems(data || [])
      setLoadedOwner(userId)
    } catch (loadError) {
      if (requestVersion.current !== version) return
      setError(['42P01', 'PGRST204', 'PGRST205'].includes(loadError.code)
        ? 'Tracker storage is not ready. Apply the local saved-search and application migration to the Supabase project.'
        : 'Applications could not be loaded. Try again.')
      setItems([])
      setLoadedOwner(userId)
    } finally {
      if (requestVersion.current === version) setLoading(false)
    }
  }, [service, userId])

  const track = useCallback(async (job) => {
    if (!configured || !supabase) throw new Error('Application tracking is not configured yet.')
    if (!userId) throw new Error('Sign in to track applications.')
    if (isLoading) throw new Error('Your tracker is loading. Please try again in a moment.')
    const existing = visibleItems.find(item => item.job_id === job.job_id)
    if (existing) return existing
    const item = await service.createApplication(userId, job)
    setItems(previous => [item, ...previous])
    setLoadedOwner(userId)
    setError('')
    return item
  }, [configured, isLoading, service, userId, visibleItems])

  const update = useCallback(async (id, patch) => {
    if (!userId) throw new Error('Sign in to update applications.')
    const item = await service.updateApplication(userId, id, patch)
    setItems(previous => previous.map(current => current.id === id ? item : current))
    setError('')
    return item
  }, [service, userId])

  const remove = useCallback(async (id) => {
    if (!userId) throw new Error('Sign in to remove applications.')
    await service.deleteApplication(userId, id)
    setItems(previous => previous.filter(item => item.id !== id))
    setError('')
  }, [service, userId])

  return { items: visibleItems, loading: isLoading, error, track, update, remove, reload, configured, user }
}
