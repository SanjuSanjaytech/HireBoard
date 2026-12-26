import test from 'node:test'
import assert from 'node:assert/strict'
import { dedupeJobs, jobIdentityKey } from './jobIdentity.js'

test('job identity deduplicates provider listings that share an application URL', () => {
  const one = { job_id: 'provider-a-1', job_apply_link: 'https://jobs.example/role?id=one', job_title: 'Engineer' }
  const duplicate = { job_id: 'provider-b-9', job_apply_link: 'https://jobs.example/role?id=two#apply', job_title: 'Software Engineer' }
  assert.equal(jobIdentityKey(one), jobIdentityKey(duplicate))
  assert.deepEqual(dedupeJobs([one, duplicate]), [one])
})

test('job identity falls back to an opaque provider ID without a safe URL', () => {
  assert.equal(jobIdentityKey({ job_id: 'opaque-77', job_apply_link: 'javascript:alert(1)' }), 'id:opaque-77')
})
