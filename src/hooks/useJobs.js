import { useState, useCallback, useEffect, useRef } from 'react'
import { searchJobs } from '../services/jobService'
import { dedupeJobs } from '../utils/jobIdentity'

export function useJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [fallback, setFallback] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const controllerRef = useRef(null)
  const requestIdRef = useRef(0)
  const nextCursorRef = useRef(null)
  const lastParamsRef = useRef({})

  const fetch = useCallback(async (params, reset = true) => {
    if (!reset && !nextCursorRef.current) return

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const requestId = ++requestIdRef.current
    const cursor = reset ? '' : nextCursorRef.current

    setLoading(true)
    setError(null)
    if (reset) setFallback(false)
    if (reset) {
      setJobs([])
      nextCursorRef.current = null
      setHasMore(false)
    }

    try {
      const response = await searchJobs({ ...params, cursor, signal: controller.signal })
      if (requestId !== requestIdRef.current) return

      setFallback(Boolean(response.fallback))

      const payload = response.data || {}
      const results = Array.isArray(payload.jobs)
        ? payload.jobs
        : Array.isArray(payload)
          ? payload
          : []
      const nextCursor = payload.cursor || null

      setJobs(previous => {
        const combined = reset ? results : [...previous, ...results]
        return dedupeJobs(combined)
      })
      nextCursorRef.current = nextCursor
      setHasMore(Boolean(nextCursor))
      lastParamsRef.current = params
    } catch (e) {
      if (e.name !== 'AbortError' && requestId === requestIdRef.current) {
        setError(e.message || 'Failed to fetch jobs')
      }
    } finally {
      if (requestId === requestIdRef.current) {
        controllerRef.current = null
        setLoading(false)
      }
    }
  }, [])

  const loadMore = useCallback(() => fetch(lastParamsRef.current, false), [fetch])

  useEffect(() => () => controllerRef.current?.abort(), [])

  return { jobs, loading, error, fallback, fetch, loadMore, hasMore }
}
