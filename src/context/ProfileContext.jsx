import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { createProfileService } from '../services/profileService'
import { ProfileContext } from './ProfileContextValue'

export function ProfileProvider({ children }) {
  const { user, loading: authLoading, configured } = useAuth()
  const userId = user?.id || null
  const service = useMemo(() => createProfileService(supabase), [])
  const [profile, setProfile] = useState(null)
  const [loadedOwner, setLoadedOwner] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')
    try {
      const result = await service.getProfile(userId)
      setProfile(result)
      setLoadedOwner(userId)
    } catch (loadError) {
      setProfile(null)
      setLoadedOwner(userId)
      setError(['42P01', 'PGRST204', 'PGRST205'].includes(loadError.code)
        ? 'Profile storage is not ready yet. Review and apply the local profile migrations to your Supabase project.'
        : 'Your profile could not be loaded. Try again.')
    } finally {
      setLoading(false)
    }
  }, [service, userId])

  useEffect(() => {
    let active = true
    if (authLoading) return undefined
    if (!userId) {
      setProfile(null)
      setLoadedOwner(null)
      setLoading(false)
      setError('')
      return undefined
    }

    setProfile(null)
    setLoadedOwner(null)
    setLoading(true)
    setError('')
    service.getProfile(userId)
      .then(result => {
        if (!active) return
        setProfile(result)
        setLoadedOwner(userId)
      })
      .catch(loadError => {
        if (!active) return
        setProfile(null)
        setLoadedOwner(userId)
        setError(['42P01', 'PGRST204', 'PGRST205'].includes(loadError.code)
          ? 'Profile storage is not ready yet. Review and apply the local profile migrations to your Supabase project.'
          : 'Your profile could not be loaded. Try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [authLoading, service, userId])

  const save = useCallback(async input => {
    if (!configured || !supabase) throw new Error('Profile storage is not configured yet.')
    if (!userId) throw new Error('Sign in to manage your profile.')
    const savedProfile = await service.saveProfile(userId, input)
    setProfile(savedProfile)
    setLoadedOwner(userId)
    setError('')
    return savedProfile
  }, [configured, service, userId])

  const uploadAvatar = useCallback(async file => {
    if (!configured || !supabase) throw new Error('Profile storage is not configured yet.')
    if (!userId) throw new Error('Sign in to manage your profile.')
    return service.uploadAvatar(userId, file)
  }, [configured, service, userId])

  const removeAvatar = useCallback(async path => {
    if (!configured || !supabase) throw new Error('Profile storage is not configured yet.')
    if (!userId) throw new Error('Sign in to manage your profile.')
    return service.removeAvatar(userId, path)
  }, [configured, service, userId])

  const value = useMemo(() => ({
    profile: loadedOwner === userId ? profile : null,
    loading: authLoading || Boolean(userId && (loading || loadedOwner !== userId)),
    error,
    reload: load,
    save,
    uploadAvatar,
    removeAvatar,
    configured,
    user,
  }), [authLoading, configured, error, load, loadedOwner, loading, profile, removeAvatar, save, uploadAvatar, user, userId])

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}
