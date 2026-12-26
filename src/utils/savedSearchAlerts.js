import { dedupeJobs } from './jobIdentity.js'

export function findNewJobs(jobs, seenJobIds = [], hasBaseline = true) {
  const seen = new Set((seenJobIds || []).map(String))
  const unique = dedupeJobs(jobs || []).filter(job => String(job?.job_id || '').trim())
  if (!hasBaseline) return []
  return unique.filter(job => !seen.has(String(job.job_id)))
}

export function nextSeenJobIds(jobs, previousIds = [], limit = 250) {
  const ids = [...(jobs || []).map(job => String(job?.job_id || '').trim()).filter(Boolean), ...(previousIds || []).map(String)]
  return [...new Set(ids)].slice(0, limit)
}
