const RAPIDAPI_HOST = 'jsearch.p.rapidapi.com'
const RAPIDAPI_BASE = `https://${RAPIDAPI_HOST}`
export { MAX_JOB_ID_LENGTH } from '../utils/jobId.js'

export function requestQuery(req) {
  const origin = `http://${req.headers.host || 'localhost'}`
  return new URL(req.url || '/', origin).searchParams
}

export function sendJson(res, status, body, cacheControl = 'no-store') {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', cacheControl)
  res.end(JSON.stringify(body))
}

export async function callJSearch(path, params) {
  const key = process.env.JSEARCH_API_KEY
  if (!key) {
    const error = new Error('Job search is not configured on the server.')
    error.status = 503
    throw error
  }

  const url = new URL(path, RAPIDAPI_BASE)
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(name, String(value))
    }
  }

  const response = await fetch(url, {
    headers: {
      'x-rapidapi-key': key,
      'x-rapidapi-host': RAPIDAPI_HOST,
    },
    signal: AbortSignal.timeout(30_000),
  })

  const text = await response.text()
  let body
  try {
    body = text ? JSON.parse(text) : {}
  } catch {
    body = { error: { message: 'The job provider returned an invalid response.' } }
  }

  if (!response.ok) {
    const error = new Error(body.error?.message || 'The job provider request failed.')
    error.status = response.status
    throw error
  }

  return body
}

export function sendMethodNotAllowed(res) {
  res.setHeader('Allow', 'GET')
  sendJson(res, 405, { error: 'Method not allowed.' })
}

export function sendProviderError(res, error) {
  const status = Number.isInteger(error.status) ? error.status : 502
  const message = status === 429
    ? 'The job provider rate limit was reached.'
    : status === 503
      ? error.message
      : 'Jobs could not be loaded right now.'

  sendJson(res, status, { error: message })
}
