import test from 'node:test'
import assert from 'node:assert/strict'
import { safeExternalUrl } from './helpers.js'

test('external job links accept only absolute HTTP and HTTPS URLs', () => {
  assert.equal(safeExternalUrl('https://jobs.example/role'), 'https://jobs.example/role')
  assert.equal(safeExternalUrl('http://jobs.example/role'), 'http://jobs.example/role')
  assert.equal(safeExternalUrl('javascript:alert(1)'), null)
  assert.equal(safeExternalUrl('data:text/html,unsafe'), null)
  assert.equal(safeExternalUrl('https://user:pass@jobs.example/role'), null)
  assert.equal(safeExternalUrl('/jobs/role'), null)
  assert.equal(safeExternalUrl(undefined), null)
})
