import test from 'node:test'
import assert from 'node:assert/strict'
import { findNewJobs, nextSeenJobIds } from './savedSearchAlerts.js'

test('first saved-search check establishes a baseline without announcing every result as new', () => {
  const jobs = [{ job_id: 'job-a' }]
  assert.deepEqual(findNewJobs(jobs, [], false), [])
  assert.deepEqual(nextSeenJobIds(jobs), ['job-a'])
})

test('later saved-search checks identify unseen provider IDs and deduplicate results', () => {
  const jobs = [{ job_id: 'job-a' }, { job_id: 'job-b' }, { job_id: 'job-b' }]
  assert.deepEqual(findNewJobs(jobs, ['job-a']), [{ job_id: 'job-b' }])
  assert.deepEqual(nextSeenJobIds(jobs, ['job-a']), ['job-a', 'job-b'])
})
