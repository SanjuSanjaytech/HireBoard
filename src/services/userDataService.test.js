import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createSavedSearchRecord,
  createUserDataService,
  normalizeSavedSearchCheck,
  normalizeApplicationPatch,
  normalizeSearchSnapshot,
  savedSearchHref,
  toApplicationJobData,
} from './userDataService.js'

function mockClient(response) {
  const calls = []
  const query = {
    select(value) { calls.push(['select', value]); return this },
    eq(field, value) { calls.push(['eq', field, value]); return this },
    in(field, value) { calls.push(['in', field, value]); return this },
    order(field, value) { calls.push(['order', field, value]); return this },
    insert(value) { calls.push(['insert', value]); return this },
    update(value) { calls.push(['update', value]); return this },
    delete() { calls.push(['delete']); return this },
    single() { return Promise.resolve(response) },
    maybeSingle() { return Promise.resolve(response) },
    then(resolve, reject) { return Promise.resolve(response).then(resolve, reject) },
  }
  return {
    calls,
    client: {
      from(table) {
        calls.push(['from', table])
        return query
      },
    },
  }
}

test('saved-search records trim text and preserve only supported search state', () => {
  const record = createSavedSearchRecord({
    query: '  React developer  ',
    location: '  Remote  ',
    employment_type: 'FULLTIME',
    date_posted: 'week',
    remote: true,
    sort: 'date',
    ignored: 'not persisted',
  })

  assert.equal(record.name, 'React developer · Remote')
  assert.deepEqual(record.search_data, {
    query: 'React developer',
    location: 'Remote',
    employment_type: 'FULLTIME',
    date_posted: 'week',
    remote: true,
    sort: 'date',
  })
  assert.equal(savedSearchHref(record.search_data), '/jobs?q=React+developer&loc=Remote&type=FULLTIME&date_posted=week&remote=true&sort=date')
})

test('saved-search input rejects empty queries and unsupported filters', () => {
  assert.throws(() => normalizeSearchSnapshot({ query: ' ' }), /keywords/)
  assert.throws(() => normalizeSearchSnapshot({ query: 'engineer', employment_type: 'OWNER' }), /employment type/)
  assert.throws(() => createSavedSearchRecord({ query: 'engineer', date_posted: 'forever' }), /posting-date/)
})

test('saved-search checks normalize bounded IDs and timestamps', () => {
  assert.deepEqual(normalizeSavedSearchCheck({ seen_job_ids: [' role-1 ', 'role-1', 'role-2'], last_checked_at: '2026-12-26T10:00:00.000Z' }), {
    seen_job_ids: ['role-1', 'role-2'],
    last_checked_at: '2026-12-26T10:00:00.000Z',
  })
  assert.throws(() => normalizeSavedSearchCheck({ seen_job_ids: Array.from({ length: 251 }, (_, index) => `role-${index}`) }), /up to 250/)
  assert.throws(() => normalizeSavedSearchCheck({ seen_job_ids: [], last_checked_at: 'not-a-date' }), /check time/)
})

test('application job snapshots omit long descriptions and unrelated provider fields', () => {
  const job = toApplicationJobData({
    job_id: 'job-1',
    job_title: 'Developer',
    employer_name: 'Example Co',
    job_description: 'A long provider description',
    internal_field: 'not needed',
    job_is_remote: 1,
  })

  assert.equal(job.job_id, 'job-1')
  assert.equal(job.job_title, 'Developer')
  assert.equal(job.job_is_remote, true)
  assert.equal('job_description' in job, false)
  assert.equal('internal_field' in job, false)
})

test('application tracker accepts long opaque provider job IDs', () => {
  const jobId = `provider-${'x'.repeat(220)}`
  assert.equal(toApplicationJobData({ job_id: jobId }).job_id, jobId)
  assert.throws(() => toApplicationJobData({ job_id: 'x'.repeat(4001) }), /valid job is required/)
})

test('application patches accept known statuses and bounded notes only', () => {
  assert.deepEqual(normalizeApplicationPatch({ status: 'interviewing', notes: 'Panel next Tuesday' }), {
    status: 'interviewing',
    notes: 'Panel next Tuesday',
  })
  assert.throws(() => normalizeApplicationPatch({ status: 'hired' }), /status/)
  assert.throws(() => normalizeApplicationPatch({ notes: 'x'.repeat(4001) }), /4,000/)
  assert.throws(() => normalizeApplicationPatch({}), /no application changes/)
})

test('application planning patches validate dates and contact details', () => {
  assert.deepEqual(normalizeApplicationPatch({
    follow_up_at: '2026-12-28', interview_at: '2026-12-30', contact_name: ' Alex Recruiter ', contact_email: ' alex@example.com ',
  }), {
    follow_up_at: '2026-12-28', interview_at: '2026-12-30', contact_name: 'Alex Recruiter', contact_email: 'alex@example.com',
  })
  assert.throws(() => normalizeApplicationPatch({ follow_up_at: '2026-02-31' }), /valid date/)
  assert.throws(() => normalizeApplicationPatch({ contact_email: 'not-an-email' }), /valid contact email/)
})

test('application list queries are explicitly scoped to the signed-in user', async () => {
  const { client, calls } = mockClient({ data: [{ id: 'application-1' }], error: null })
  const service = createUserDataService(client)

  const rows = await service.listApplications('auth-user-1')

  assert.deepEqual(rows, [{ id: 'application-1', timeline: [] }])
  assert.ok(calls.some(call => call[0] === 'from' && call[1] === 'applications'))
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'user_id' && call[2] === 'auth-user-1'))
  assert.ok(calls.some(call => call[0] === 'from' && call[1] === 'application_events'))
  assert.ok(calls.some(call => call[0] === 'in' && call[1] === 'application_id' && call[2][0] === 'application-1'))
})

test('saved-search inserts include the authenticated owner and normalized state', async () => {
  const { client, calls } = mockClient({ data: { id: 'search-1' }, error: null })
  const service = createUserDataService(client)

  await service.createSavedSearch('auth-user-2', { query: 'Designer', location: 'Austin' })

  const insert = calls.find(call => call[0] === 'insert')?.[1]
  assert.equal(insert.user_id, 'auth-user-2')
  assert.equal(insert.name, 'Designer · Austin')
  assert.equal(insert.search_data.query, 'Designer')
})

test('saved-search check updates are scoped to both owner and saved-search ID', async () => {
  const { client, calls } = mockClient({ data: { id: 'search-2' }, error: null })
  await createUserDataService(client).updateSavedSearch('auth-user-2', 'search-2', {
    seen_job_ids: ['job-a'], last_checked_at: '2026-12-26T10:00:00.000Z',
  })
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'user_id' && call[2] === 'auth-user-2'))
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'id' && call[2] === 'search-2'))
})

test('application inserts set the owner and initial status while storing a compact job snapshot', async () => {
  const { client, calls } = mockClient({ data: { id: 'application-2' }, error: null })
  const service = createUserDataService(client)

  await service.createApplication('auth-user-4', {
    job_id: 'job-2',
    job_title: 'Frontend Engineer',
    employer_name: 'Example Co',
    job_description: 'This should not be copied into tracker data.',
  })

  const insert = calls.find(call => call[0] === 'insert')?.[1]
  assert.equal(insert.user_id, 'auth-user-4')
  assert.equal(insert.status, 'saved')
  assert.equal(insert.job_id, 'job-2')
  assert.equal('job_description' in insert.job_data, false)
})

test('application updates filter by both owner and application id', async () => {
  const { client, calls } = mockClient({ data: { id: 'application-3', status: 'applied' }, error: null })
  const service = createUserDataService(client)

  await service.updateApplication('auth-user-5', 'application-3', { status: 'applied' })

  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'user_id' && call[2] === 'auth-user-5'))
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'id' && call[2] === 'application-3'))
  assert.equal(calls.find(call => call[0] === 'update')?.[1].status, 'applied')
})

test('application resume references are checked against the signed-in owner', async () => {
  const { client, calls } = mockClient({ data: { id: 'application-3' }, error: null })
  const service = createUserDataService(client)
  const resumeId = '019f7a97-e1cc-7fb0-a17b-4a93fec993cc'

  await service.updateApplication('auth-user-5', 'application-3', { resume_id: resumeId })

  assert.ok(calls.some(call => call[0] === 'from' && call[1] === 'resumes'))
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'user_id' && call[2] === 'auth-user-5'))
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'id' && call[2] === resumeId))
})

test('service surfaces database errors to callers', async () => {
  const { client } = mockClient({ data: null, error: new Error('mock database rejection') })
  const service = createUserDataService(client)
  await assert.rejects(service.listApplications('auth-user-6'), /mock database rejection/)
})

test('missing saved-search migration is reported as a local setup step', async () => {
  const { client } = mockClient({ data: null, error: Object.assign(new Error('Could not find table'), { code: 'PGRST205' }) })
  const service = createUserDataService(client)
  await assert.rejects(service.listSavedSearches('auth-user-7'), error => error.code === 'PGRST205' && /required local Supabase migration/.test(error.message))
})

test('service refuses account data access without an owner or configured client', async () => {
  const service = createUserDataService(null)
  assert.throws(() => service.listSavedSearches(''), /Sign in/)
  await assert.rejects(service.listApplications('auth-user-3'), /not configured/)
})
