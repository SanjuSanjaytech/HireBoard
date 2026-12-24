import test from 'node:test'
import assert from 'node:assert/strict'
import { getJobDetails, getSimilarJobs, searchJobs } from './jobService.js'

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

test('search sends only supported filters and returns the provider payload', async t => {
  const originalFetch = globalThis.fetch
  let requestedUrl
  globalThis.fetch = async url => {
    requestedUrl = new URL(url, 'http://hireboard.test')
    return jsonResponse({ data: { jobs: [{ job_id: 'role-1' }], cursor: 'next-page' } })
  }
  t.after(() => { globalThis.fetch = originalFetch })

  const result = await searchJobs({ query: 'designer', location: 'Portland', employment_type: 'FULLTIME', date_posted: 'week', remote: true })

  assert.equal(requestedUrl.pathname, '/api/jobs/search')
  assert.equal(requestedUrl.searchParams.get('query'), 'designer in Portland')
  assert.equal(requestedUrl.searchParams.get('employment_type'), 'FULLTIME')
  assert.equal(requestedUrl.searchParams.get('date_posted'), 'week')
  assert.equal(requestedUrl.searchParams.get('remote'), 'true')
  assert.deepEqual(result.data.jobs, [{ job_id: 'role-1' }])
  assert.equal(result.data.cursor, 'next-page')
})

test('provider 429 returns explicitly flagged demo listings', async t => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => jsonResponse({ error: 'rate limited' }, 429)
  t.after(() => { globalThis.fetch = originalFetch })

  const result = await searchJobs({ query: 'engineer' })

  assert.equal(result.fallback, true)
  assert.equal(result.data.cursor, null)
  assert.ok(result.data.jobs.length > 0)
})

test('provider errors surface as errors for retry UI', async t => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => jsonResponse({ error: 'temporarily unavailable' }, 503)
  t.after(() => { globalThis.fetch = originalFetch })
  await assert.rejects(searchJobs({ query: 'engineer' }), error => error.status === 503 && /temporarily unavailable/.test(error.message))
})

test('details and similar-job requests use the same-origin API endpoints', async t => {
  const originalFetch = globalThis.fetch
  const requested = []
  globalThis.fetch = async url => {
    requested.push(new URL(url, 'http://hireboard.test'))
    return jsonResponse({ data: [] })
  }
  t.after(() => { globalThis.fetch = originalFetch })

  await getJobDetails('external-role')
  await getSimilarJobs('external-role')
  assert.deepEqual(requested.map(url => url.pathname), ['/api/jobs/details', '/api/jobs/similar'])
  assert.equal(requested[0].searchParams.get('job_id'), 'external-role')
})

test('job details preserve the requested ID when the provider omits it from the detail record', async t => {
  const originalFetch = globalThis.fetch
  let requestedUrl
  globalThis.fetch = async url => {
    requestedUrl = new URL(url, 'http://hireboard.test')
    return jsonResponse({ data: [{ job_title: 'Frontend Engineer' }] })
  }
  t.after(() => { globalThis.fetch = originalFetch })

  const requestedJobId = `provider-${'x'.repeat(220)}`
  const result = await getJobDetails(requestedJobId)

  assert.equal(requestedUrl.searchParams.get('job_id'), requestedJobId)
  assert.equal(result.data[0].job_id, requestedJobId)
})
