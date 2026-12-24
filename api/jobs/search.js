import { callJSearch, requestQuery, sendJson, sendMethodNotAllowed, sendProviderError } from '../../src/server/jsearch.js'

const EMPLOYMENT_TYPES = new Set(['FULLTIME', 'PARTTIME', 'CONTRACTOR', 'INTERN'])
const DATE_FILTERS = new Set(['today', '3days', 'week', 'month'])
const SEARCH_CACHE = 'public, s-maxage=30, stale-while-revalidate=120'

export async function searchHandler(req, res) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res)

  const queryParams = requestQuery(req)
  const query = (queryParams.get('query') || '').trim()
  const employmentType = queryParams.get('employment_type') || ''
  const datePosted = queryParams.get('date_posted') || ''
  const cursor = queryParams.get('cursor') || ''
  const remote = queryParams.get('remote') === 'true'

  if (!query || query.length > 200) {
    return sendJson(res, 400, { error: 'Enter a search query of 1 to 200 characters.' })
  }
  if (employmentType && !EMPLOYMENT_TYPES.has(employmentType)) {
    return sendJson(res, 400, { error: 'Unsupported employment type.' })
  }
  if (datePosted && !DATE_FILTERS.has(datePosted)) {
    return sendJson(res, 400, { error: 'Unsupported posting-date filter.' })
  }
  if (cursor.length > 4000) {
    return sendJson(res, 400, { error: 'Invalid pagination cursor.' })
  }

  try {
    const body = await callJSearch('/search-v2', {
      query,
      num_pages: 1,
      cursor,
      employment_types: employmentType,
      date_posted: datePosted,
      work_from_home: remote ? 'true' : '',
    })

    return sendJson(res, 200, body, SEARCH_CACHE)
  } catch (error) {
    return sendProviderError(res, error)
  }
}

export default searchHandler
