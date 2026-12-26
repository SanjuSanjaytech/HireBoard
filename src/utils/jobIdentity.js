export function jobIdentityKey(job = {}) {
  const applyLink = String(job.job_apply_link || '').trim()
  if (applyLink) {
    try {
      const url = new URL(applyLink)
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        url.search = ''
        url.hash = ''
        return `url:${url.toString().replace(/\/$/, '').toLowerCase()}`
      }
    } catch { /* Fall back to the source's stable job ID. */ }
  }
  const jobId = String(job.job_id || '').trim()
  if (jobId) return `id:${jobId}`
  return [job.job_title, job.employer_name, job.job_city, job.job_country]
    .map(value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' '))
    .join('|')
}

export function dedupeJobs(jobs = []) {
  const seen = new Set()
  return jobs.filter(job => {
    const key = jobIdentityKey(job)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}
