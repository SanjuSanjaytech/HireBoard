import { callJSearch, MAX_JOB_ID_LENGTH, requestQuery, sendJson, sendMethodNotAllowed, sendProviderError } from '../../src/server/jsearch.js'

export async function similarHandler(req, res) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res)

  const jobId = (requestQuery(req).get('job_id') || '').trim()
  if (!jobId || jobId.length > MAX_JOB_ID_LENGTH) {
    return sendJson(res, 400, { error: 'A valid job ID is required.' })
  }

  try {
    const body = await callJSearch('/similar-jobs', { job_id: jobId, num_pages: 1 })
    return sendJson(res, 200, body, 'public, s-maxage=300, stale-while-revalidate=900')
  } catch (error) {
    return sendProviderError(res, error)
  }
}

export default similarHandler
