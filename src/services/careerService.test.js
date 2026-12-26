import test from 'node:test'
import assert from 'node:assert/strict'
import { createCareerService, normalizeCompany, validateResumeFile, MAX_RESUME_BYTES } from './careerService.js'

function mockClient(response = { data: { id: 'resume-1', file_path: 'owner-a/resume.pdf' }, error: null }) {
  const calls = []
  const storageCalls = []
  const query = {
    select(value) { calls.push(['select', value]); return this },
    eq(field, value) { calls.push(['eq', field, value]); return this },
    order(field, value) { calls.push(['order', field, value]); return this },
    upsert(value, options) { calls.push(['upsert', value, options]); return this },
    insert(value) { calls.push(['insert', value]); return this },
    delete() { calls.push(['delete']); return this },
    single() { return Promise.resolve(response) },
    maybeSingle() { return Promise.resolve(response) },
    then(resolve, reject) { return Promise.resolve(response).then(resolve, reject) },
  }
  const storage = {
    upload(path, file, options) { storageCalls.push(['upload', path, file, options]); return Promise.resolve({ data: {}, error: null }) },
    remove(paths) { storageCalls.push(['remove', paths]); return Promise.resolve({ data: {}, error: null }) },
    createSignedUrl(path, seconds, options) { storageCalls.push(['signed', path, seconds, options]); return Promise.resolve({ data: { signedUrl: 'https://storage.invalid/private.pdf' }, error: null }) },
  }
  return {
    calls,
    storageCalls,
    client: {
      from(table) { calls.push(['from', table]); return query },
      storage: { from(bucket) { storageCalls.push(['bucket', bucket]); return storage } },
    },
  }
}

test('company watchlist normalization keeps safe links and stable name keys', () => {
  assert.deepEqual(normalizeCompany({ employer_name: '  North Star, Inc. ', employer_website: 'https://northstar.example/jobs', employer_logo: 'javascript:alert(1)' }), {
    company_key: 'north star inc',
    company_name: 'North Star, Inc.',
    employer_website: 'https://northstar.example/jobs',
    employer_logo: '',
  })
})

test('resume uploads require a PDF no larger than 10 MB', () => {
  assert.equal(validateResumeFile({ type: 'application/pdf', size: 100 }), true)
  assert.throws(() => validateResumeFile({ type: 'text/html', size: 100 }), /Choose a PDF/)
  assert.throws(() => validateResumeFile({ type: 'application/pdf', size: MAX_RESUME_BYTES + 1 }), /10 MB/)
})

test('resume storage paths are owner-scoped and downloads use short-lived signed URLs', async () => {
  const { client, calls, storageCalls } = mockClient()
  const url = await createCareerService(client).getResumeUrl('owner-a', 'resume-1')
  assert.equal(url, 'https://storage.invalid/private.pdf')
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'user_id' && call[2] === 'owner-a'))
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'id' && call[2] === 'resume-1'))
  assert.deepEqual(storageCalls.at(-1), ['signed', 'owner-a/resume.pdf', 300, { download: true }])
})

test('resume uploads verify the PDF signature and use a private per-owner object path', async () => {
  const { client, calls, storageCalls } = mockClient({ data: { id: 'resume-2', name: 'Frontend', file_path: 'owner-b/unique.pdf' }, error: null })
  const pdf = new Blob(['%PDF-1.7\ncontent'], { type: 'application/pdf' })
  const result = await createCareerService(client).uploadResume('owner-b', pdf, ' Frontend ')
  assert.equal(result.id, 'resume-2')
  const upload = storageCalls.find(call => call[0] === 'upload')
  assert.match(upload[1], /^owner-b\/[\w-]+\.pdf$/)
  assert.deepEqual(upload[3], { cacheControl: '3600', contentType: 'application/pdf', upsert: false })
  const insert = calls.find(call => call[0] === 'insert')?.[1]
  assert.equal(insert.user_id, 'owner-b')
  assert.equal(insert.name, 'Frontend')
})
