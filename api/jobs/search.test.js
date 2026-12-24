import test from 'node:test'
import assert from 'node:assert/strict'
import { searchHandler } from './search.js'

function mockResponse() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name] = value },
    end(body) { this.body = body },
  }
}

test('search proxy validates filters and forwards only supported provider parameters', async t => {
  const previousKey = process.env.JSEARCH_API_KEY
  const originalFetch = globalThis.fetch
  process.env.JSEARCH_API_KEY = 'mock-server-only-key'
  let requestUrl
  let requestHeaders
  globalThis.fetch = async (url, options) => {
    requestUrl = new URL(url)
    requestHeaders = options.headers
    return new Response(JSON.stringify({ data: [{ job_id: 'role-1' }] }), { status: 200 })
  }
  t.after(() => {
    globalThis.fetch = originalFetch
    if (previousKey === undefined) delete process.env.JSEARCH_API_KEY
    else process.env.JSEARCH_API_KEY = previousKey
  })

  const response = mockResponse()
  await searchHandler({
    method: 'GET',
    url: '/api/jobs/search?query=engineer%20in%20Remote&employment_type=FULLTIME&date_posted=week&remote=true&cursor=page-2',
    headers: { host: 'hireboard.test' },
  }, response)

  assert.equal(response.statusCode, 200)
  assert.equal(requestUrl.pathname, '/search-v2')
  assert.equal(requestUrl.searchParams.get('query'), 'engineer in Remote')
  assert.equal(requestUrl.searchParams.get('employment_types'), 'FULLTIME')
  assert.equal(requestUrl.searchParams.get('date_posted'), 'week')
  assert.equal(requestUrl.searchParams.get('work_from_home'), 'true')
  assert.equal(requestUrl.searchParams.get('cursor'), 'page-2')
  assert.equal(requestHeaders['x-rapidapi-key'], 'mock-server-only-key')
  assert.equal(requestHeaders['x-rapidapi-host'], 'jsearch.p.rapidapi.com')
  assert.equal(response.headers['Cache-Control'], 'public, s-maxage=30, stale-while-revalidate=120')
})

test('search proxy rejects unsupported filters before calling the provider', async t => {
  const previousKey = process.env.JSEARCH_API_KEY
  const originalFetch = globalThis.fetch
  process.env.JSEARCH_API_KEY = 'mock-server-only-key'
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('Unexpected fetch') }
  t.after(() => {
    globalThis.fetch = originalFetch
    if (previousKey === undefined) delete process.env.JSEARCH_API_KEY
    else process.env.JSEARCH_API_KEY = previousKey
  })

  const response = mockResponse()
  await searchHandler({ method: 'GET', url: '/api/jobs/search?query=engineer&employment_type=OWNER', headers: {} }, response)
  assert.equal(response.statusCode, 400)
  assert.equal(called, false)
})

test('missing server configuration returns a safe 503 without attempting a provider request', async t => {
  const previousKey = process.env.JSEARCH_API_KEY
  const originalFetch = globalThis.fetch
  delete process.env.JSEARCH_API_KEY
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('Unexpected fetch') }
  t.after(() => {
    globalThis.fetch = originalFetch
    if (previousKey !== undefined) process.env.JSEARCH_API_KEY = previousKey
  })

  const response = mockResponse()
  await searchHandler({ method: 'GET', url: '/api/jobs/search?query=engineer', headers: {} }, response)
  assert.equal(response.statusCode, 503)
  assert.match(response.body, /not configured on the server/)
  assert.equal(called, false)
})
