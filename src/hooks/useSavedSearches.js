import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { supabase } from '../lib/supabase'
import { createUserDataService } from '../services/userDataService'

export function useSavedSearches({ load = true } = {}) {
  const { user, loading: authLoading, configured } = useAuth()
  const userId = user?.id || null
  const service = useMemo(() => createUserDataService(supabase), [])
  const [items, setItems] = useState([])
  const [loadedOwner, setLoadedOwner] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const requestVersion = useRef(0)

  useEffect(() => {
    if (!load || authLoading) return undefined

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
    service.listSavedSearches(userId)
      .then(data => {
        if (requestVersion.current !== version) return
        setItems(data || [])
        setLoadedOwner(userId)
        setLoading(false)
      })
      .catch(loadError => {
        if (requestVersion.current !== version) return
        setError(['42P01', 'PGRST204', 'PGRST205'].includes(loadError.code)
          ? 'Saved-search storage is not ready. Apply the local workflow migrations to the Supabase project.'
          : 'Saved searches could not be loaded. Try again.')
        setItems([])
        setLoadedOwner(userId)
        setLoading(false)
      })

    return () => {
      if (requestVersion.current === version) requestVersion.current += 1
    }
  }, [authLoading, load, service, userId])

  const visibleItems = loadedOwner === userId ? items : []
  const isLoading = authLoading || (load && (loading || (userId && loadedOwner !== userId)))

  const reload = useCallback(async () => {
    if (!userId) return
    const version = ++requestVersion.current
    setLoading(true)
    setError('')
    try {
      const data = await service.listSavedSearches(userId)
      if (requestVersion.current !== version) return
      setItems(data || [])
      setLoadedOwner(userId)
    } catch (loadError) {
      if (requestVersion.current !== version) return
      setError(['42P01', 'PGRST204', 'PGRST205'].includes(loadError.code)
        ? 'Saved-search storage is not ready. Apply the local workflow migrations to the Supabase project.'
        : 'Saved searches could not be loaded. Try again.')
      setItems([])
      setLoadedOwner(userId)
    } finally {
      if (requestVersion.current === version) setLoading(false)
    }
  }, [service, userId])

  const save = useCallback(async (search) => {
    if (!configured || !supabase) throw new Error('Saved searches are not configured yet.')
    if (!userId) throw new Error('Sign in to save searches.')
    const item = await service.createSavedSearch(userId, search)
    if (load) {
      setItems(previous => [item, ...previous])
      setLoadedOwner(userId)
    }
    setError('')
    return item
  }, [configured, load, service, userId])

  const remove = useCallback(async (id) => {
    if (!userId) throw new Error('Sign in to manage saved searches.')
    await service.deleteSavedSearch(userId, id)
    setItems(previous => previous.filter(item => item.id !== id))
    setError('')
  }, [service, userId])

  const update = useCallback(async (id, patch) => {
    if (!userId) throw new Error('Sign in to update saved searches.')
    const item = await service.updateSavedSearch(userId, id, patch)
    setItems(previous => previous.map(current => current.id === id ? item : current))
    setError('')
    return item
  }, [service, userId])

  return { items: visibleItems, loading: isLoading, error, save, remove, update, reload, configured, user }
}
