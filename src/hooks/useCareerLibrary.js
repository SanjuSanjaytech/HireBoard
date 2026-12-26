import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { supabase } from '../lib/supabase'
import { createCareerService, normalizeCompany } from '../services/careerService'

export function useCareerLibrary() {
  const { user, loading: authLoading, configured } = useAuth()
  const userId = user?.id || null
  const service = useMemo(() => createCareerService(supabase), [])
  const [companies, setCompanies] = useState([])
  const [resumes, setResumes] = useState([])
  const [loadedOwner, setLoadedOwner] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const versionRef = useRef(0)

  const load = useCallback(async () => {
    if (!userId) return
    const version = ++versionRef.current
    setLoading(true)
    setError('')
    try {
      const [nextCompanies, nextResumes] = await Promise.all([service.listCompanies(userId), service.listResumes(userId)])
      if (versionRef.current !== version) return
      setCompanies(nextCompanies || [])
      setResumes(nextResumes || [])
      setLoadedOwner(userId)
    } catch (loadError) {
      if (versionRef.current !== version) return
      setCompanies([])
      setResumes([])
      setLoadedOwner(userId)
      setError(loadError.message || 'Your career library could not be loaded.')
    } finally {
      if (versionRef.current === version) setLoading(false)
    }
  }, [service, userId])

  useEffect(() => {
    if (authLoading) return undefined
    if (!userId) {
      setCompanies([])
      setResumes([])
      setLoadedOwner(null)
      setLoading(false)
      setError('')
      return undefined
    }
    setCompanies([])
    setResumes([])
    setLoadedOwner(null)
    void load()
    return () => { versionRef.current += 1 }
  }, [authLoading, load, userId])

  const visibleCompanies = useMemo(() => loadedOwner === userId ? companies : [], [companies, loadedOwner, userId])
  const visibleResumes = useMemo(() => loadedOwner === userId ? resumes : [], [loadedOwner, resumes, userId])
  const isLoading = authLoading || Boolean(userId && (loading || loadedOwner !== userId))

  const follow = useCallback(async company => {
    if (!configured || !supabase) throw new Error('Company watchlists are not configured yet.')
    if (!userId) throw new Error('Sign in to follow companies.')
    const normalized = normalizeCompany(company)
    const existing = visibleCompanies.find(item => item.company_key === normalized.company_key)
    if (existing) return existing
    const result = await service.followCompany(userId, company)
    setCompanies(current => [result, ...current.filter(item => item.company_key !== result.company_key)])
    setLoadedOwner(userId)
    return result
  }, [configured, service, userId, visibleCompanies])

  const unfollow = useCallback(async id => {
    if (!userId) throw new Error('Sign in to manage your company watchlist.')
    await service.unfollowCompany(userId, id)
    setCompanies(current => current.filter(item => item.id !== id))
  }, [service, userId])

  const uploadResume = useCallback(async (file, name) => {
    if (!configured || !supabase) throw new Error('Resume storage is not configured yet.')
    if (!userId) throw new Error('Sign in to manage resumes.')
    const resume = await service.uploadResume(userId, file, name)
    setResumes(current => [resume, ...current])
    setLoadedOwner(userId)
    return resume
  }, [configured, service, userId])

  const openResume = useCallback(async id => {
    if (!userId) throw new Error('Sign in to open private resumes.')
    return service.getResumeUrl(userId, id)
  }, [service, userId])

  const deleteResume = useCallback(async id => {
    if (!userId) throw new Error('Sign in to delete private resumes.')
    await service.deleteResume(userId, id)
    setResumes(current => current.filter(item => item.id !== id))
  }, [service, userId])

  return { companies: visibleCompanies, resumes: visibleResumes, loading: isLoading, error, reload: load, follow, unfollow, uploadResume, openResume, deleteResume, configured, user }
}
