import test from 'node:test'
import assert from 'node:assert/strict'
import { createProfileService, normalizeProfile, validateAvatarFile, MAX_AVATAR_BYTES } from './profileService.js'

function mockClient(response, storageData = {}) {
  const calls = []
  const query = {
    select(value) { calls.push(['select', value]); return this },
    eq(field, value) { calls.push(['eq', field, value]); return this },
    upsert(value, options) { calls.push(['upsert', value, options]); return this },
    maybeSingle() { return Promise.resolve(response) },
    single() { return Promise.resolve(response) },
  }
  const storageCalls = []
  const storage = {
    upload(path, file, options) { storageCalls.push(['upload', path, file, options]); return Promise.resolve(storageData.upload || { data: {}, error: null }) },
    remove(paths) { storageCalls.push(['remove', paths]); return Promise.resolve(storageData.remove || { data: {}, error: null }) },
    async createSignedUrl(path, seconds) {
      storageCalls.push(['signed', path, seconds])
      return storageData.signed || { data: { signedUrl: 'https://storage.invalid/signed-photo' }, error: null }
    },
  }
  return {
    calls,
    storageCalls,
    client: { from(table) { calls.push(['from', table]); return query }, storage: { from(bucket) { storageCalls.push(['bucket', bucket]); return storage } } },
  }
}

test('profile input trims fields and stores only supported preferences', () => {
  assert.deepEqual(normalizeProfile({
    full_name: '  Sam Rivera ',
    headline: ' Product designer ',
    location: ' Portland ',
    summary: '  I build useful products. ',
    skills: 'Figma, Research\nFigma',
    target_roles: 'Product designer, UX researcher\nProduct designer',
    experience_years: '5',
    linkedin_url: 'https://www.linkedin.com/in/sam-rivera/',
    portfolio_url: 'https://samrivera.dev/',
    preferences: { employment_type: 'FULLTIME', remote: true, ignored: 'no' },
    ignored: 'no',
  }), {
    full_name: 'Sam Rivera',
    headline: 'Product designer',
    location: 'Portland',
    summary: 'I build useful products.',
    skills: ['Figma', 'Research'],
    target_roles: ['Product designer', 'UX researcher'],
    experience_years: 5,
    linkedin_url: 'https://www.linkedin.com/in/sam-rivera',
    portfolio_url: 'https://samrivera.dev',
    preferences: { employment_type: 'FULLTIME', remote: true },
  })
})

test('profile validation rejects invalid name, unsupported type, and oversized skill lists', () => {
  assert.throws(() => normalizeProfile({ full_name: ' ' }), /Name is required/)
  assert.throws(() => normalizeProfile({ full_name: 'A'.repeat(101) }), /100 characters/)
  assert.throws(() => normalizeProfile({ full_name: 'Sam', preferences: { employment_type: 'TEMP' } }), /supported employment type/)
  assert.throws(() => normalizeProfile({ full_name: 'Sam', skills: Array.from({ length: 21 }, (_, index) => `Skill ${index}`) }), /up to 20 skills/)
  assert.throws(() => normalizeProfile({ full_name: 'Sam', skills: ['x'.repeat(41)] }), /40 characters/)
  assert.throws(() => normalizeProfile({ full_name: 'Sam', target_roles: Array.from({ length: 7 }, (_, index) => `Role ${index}`) }), /up to 6 target roles/)
  assert.throws(() => normalizeProfile({ full_name: 'Sam', experience_years: 2.5 }), /whole number from 0 to 60/)
  assert.throws(() => normalizeProfile({ full_name: 'Sam', linkedin_url: 'https://linkedin.com.evil.example/in/sam' }), /point to linkedin.com/)
  assert.throws(() => normalizeProfile({ full_name: 'Sam', portfolio_url: 'javascript:alert(1)' }), /valid HTTPS link/)
})

test('profile reads are scoped to the requested signed-in owner', async () => {
  const row = { user_id: 'owner-a', full_name: 'Sam Rivera' }
  const { client, calls } = mockClient({ data: row, error: null })
  const service = createProfileService(client)

  assert.equal(await service.getProfile('owner-a'), row)
  assert.ok(calls.some(call => call[0] === 'from' && call[1] === 'profiles'))
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'user_id' && call[2] === 'owner-a'))
})

test('profile saves upsert normalized private fields under the signed-in owner', async () => {
  const { client, calls } = mockClient({ data: { user_id: 'owner-b', full_name: 'Sam' }, error: null })
  const service = createProfileService(client)

  await service.saveProfile('owner-b', {
    full_name: ' Sam ', headline: ' Engineer ', location: '', skills: ['React'],
    summary: 'Builds accessible web apps.', target_roles: ['Frontend engineer'], experience_years: 4,
    linkedin_url: 'https://www.linkedin.com/in/sam', portfolio_url: 'https://sam.dev',
    preferences: { employment_type: 'PARTTIME', remote: false },
  })

  const [, payload, options] = calls.find(call => call[0] === 'upsert')
  assert.equal(payload.user_id, 'owner-b')
  assert.equal(payload.full_name, 'Sam')
  assert.deepEqual(payload.skills, ['React'])
  assert.deepEqual(payload.target_roles, ['Frontend engineer'])
  assert.equal(payload.summary, 'Builds accessible web apps.')
  assert.equal(payload.experience_years, 4)
  assert.equal(payload.linkedin_url, 'https://www.linkedin.com/in/sam')
  assert.equal(payload.portfolio_url, 'https://sam.dev')
  assert.deepEqual(payload.preferences, { employment_type: 'PARTTIME', remote: false })
  assert.deepEqual(options, { onConflict: 'user_id' })
})

test('profile service refuses signed-out and unconfigured access', async () => {
  const unconfigured = createProfileService(null)
  await assert.rejects(unconfigured.getProfile(''), /Sign in/)
  await assert.rejects(unconfigured.getProfile('owner-c'), /not configured/)
  await assert.rejects(unconfigured.saveProfile('', { full_name: 'Sam' }), /Sign in/)
})

test('profile photos validate type and size before upload', () => {
  assert.equal(validateAvatarFile({ type: 'image/webp', size: 100 }), 'webp')
  assert.throws(() => validateAvatarFile({ type: 'image/svg+xml', size: 100 }), /JPG, PNG, WebP, or AVIF/)
  assert.throws(() => validateAvatarFile({ type: 'image/png', size: MAX_AVATAR_BYTES + 1 }), /5 MB or smaller/)
  assert.throws(() => validateAvatarFile({ type: 'image/png', size: 0 }), /not empty/)
})

test('profile photo uploads use a private owner folder and the validated content type', async () => {
  const { client, storageCalls } = mockClient({ data: null, error: null })
  const file = new Blob([Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])], { type: 'image/png' })
  const path = await createProfileService(client).uploadAvatar('owner-photo', file)
  assert.match(path, /^owner-photo\/[\w-]+\.png$/)
  assert.deepEqual(storageCalls[0], ['bucket', 'profile-photos'])
  assert.equal(storageCalls[1][0], 'upload')
  assert.equal(storageCalls[1][2], file)
  assert.deepEqual(storageCalls[1][3], { cacheControl: '3600', contentType: 'image/png', upsert: false })
})

test('profile photo upload rejects a file whose bytes do not match its claimed image type', async () => {
  const { client, storageCalls } = mockClient({ data: null, error: null })
  const fakePng = new Blob([new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7])], { type: 'image/png' })
  await assert.rejects(createProfileService(client).uploadAvatar('owner-photo', fakePng), /does not match/)
  assert.equal(storageCalls.some(call => call[0] === 'upload'), false)
})

test('profile photo paths and deletion are scoped to the signed-in owner', async () => {
  const { client, storageCalls } = mockClient({ data: { user_id: 'owner-photo', full_name: 'Sam', avatar_path: 'owner-photo/photo.webp' }, error: null })
  const service = createProfileService(client)
  await assert.rejects(service.saveProfile('owner-photo', { full_name: 'Sam', avatar_path: 'other-user/photo.webp' }), /belong to the signed-in user/)
  await assert.rejects(service.removeAvatar('owner-photo', 'other-user/photo.webp'), /belong to the signed-in user/)
  await service.removeAvatar('owner-photo', 'owner-photo/photo.webp')
  assert.deepEqual(storageCalls.at(-1), ['remove', ['owner-photo/photo.webp']])
})

test('private profile photos are displayed through a signed URL', async () => {
  const row = { user_id: 'owner-photo', full_name: 'Sam', avatar_path: 'owner-photo/photo.webp' }
  const { client, storageCalls } = mockClient({ data: row, error: null })
  const profile = await createProfileService(client).getProfile('owner-photo')
  assert.equal(profile.avatar_url, 'https://storage.invalid/signed-photo')
  assert.deepEqual(storageCalls.at(-1), ['signed', row.avatar_path, 3600])
})

test('missing profile migration is reported without exposing a database response', async () => {
  const { client } = mockClient({ data: null, error: Object.assign(new Error('Could not find table'), { code: 'PGRST205' }) })
  await assert.rejects(createProfileService(client).getProfile('owner-d'), error => error.code === 'PGRST205' && /Apply the local profile migration/.test(error.message))
})
