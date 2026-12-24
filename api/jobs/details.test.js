import test from 'node:test'
import assert from 'node:assert/strict'
import { detailsHandler } from './details.js'

function mockResponse() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name] = value },
    end(body) { this.body = body },
  }
}

test('details endpoint forwards long opaque job IDs without truncating them', async t => {
  const previousKey = process.env.JSEARCH_API_KEY
  const originalFetch = globalThis.fetch
  const jobId = `provider-${'x'.repeat(220)}`
  let requestUrl
  process.env.JSEARCH_API_KEY = 'mock-server-only-key'
  globalThis.fetch = async url => {
    requestUrl = new URL(url)
    return new Response(JSON.stringify({ data: [{ job_id: jobId }] }), { status: 200 })
  }
  t.after(() => {
    globalThis.fetch = originalFetch
    if (previousKey === undefined) delete process.env.JSEARCH_API_KEY
    else process.env.JSEARCH_API_KEY = previousKey
  })

  const response = mockResponse()
  await detailsHandler({
    method: 'GET',
    url: `/api/jobs/details?job_id=${encodeURIComponent(jobId)}`,
    headers: { host: 'hireboard.test' },
  }, response)

  assert.equal(response.statusCode, 200)
  assert.equal(requestUrl.pathname, '/job-details')
  assert.equal(requestUrl.searchParams.get('job_id'), jobId)
})

test('details endpoint rejects a missing job ID before calling the provider', async t => {
  const originalFetch = globalThis.fetch
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('Unexpected provider request') }
  t.after(() => { globalThis.fetch = originalFetch })

  const response = mockResponse()
  await detailsHandler({ method: 'GET', url: '/api/jobs/details?job_id=%20', headers: {} }, response)

  assert.equal(response.statusCode, 400)
  assert.match(response.body, /valid job ID is required/)
  assert.equal(called, false)
})
