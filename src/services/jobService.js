import { mockJobs } from '../data/mockJobs.js'

async function getJson(url, signal) {
  const response = await fetch(url, { signal })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(body.error || 'The request could not be completed.')
    error.status = response.status
    throw error
  }
  return body
}

export const searchJobs = async ({
  query = 'developer',
  location = '',
  cursor = '',
  employment_type = '',
  date_posted = '',
  remote = false,
  signal,
}) => {
  const params = new URLSearchParams({
    query: location ? `${query} in ${location}` : query,
  })
  if (cursor) params.set('cursor', cursor)
  if (employment_type) params.set('employment_type', employment_type)
  if (date_posted) params.set('date_posted', date_posted)
  if (remote) params.set('remote', 'true')

  try {
    return await getJson(`/api/jobs/search?${params.toString()}`, signal)
  } catch (error) {
    if (error.status === 429) {
      return {
        data: { jobs: mockJobs, cursor: null },
        fallback: true,
      };
    }

    throw error;
  }
};

export const getJobDetails = async (job_id, signal) => {
  const requestedJobId = String(job_id || '').trim()
  if (!requestedJobId || requestedJobId.length > 4000) throw new Error('A valid job ID is required.')

  if (requestedJobId.startsWith('mock-')) {
    return {
      data: mockJobs.filter(
        job => job.job_id === requestedJobId
      )
    }
  }

  const params = new URLSearchParams({ job_id: requestedJobId })
  const response = await getJson(`/api/jobs/details?${params.toString()}`, signal)
  if (!Array.isArray(response.data) || !response.data[0]) return response
  return {
    ...response,
    data: response.data.map((job, index) => index === 0 && !String(job?.job_id || '').trim()
      ? { ...job, job_id: requestedJobId }
      : job),
  }
}

export const getSimilarJobs = async (job_id, signal) => {
  const params = new URLSearchParams({ job_id })
  return getJson(`/api/jobs/similar?${params.toString()}`, signal)
}
