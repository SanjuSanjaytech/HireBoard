import test from 'node:test'
import assert from 'node:assert/strict'
import { startOAuthSignIn } from './authService.js'

test('OAuth starts a supported provider and returns to the supplied app origin', async () => {
  const calls = []
  const client = {
    auth: {
      async signInWithOAuth(options) {
        calls.push(options)
        return { data: { url: 'https://provider.example/oauth' }, error: null }
      },
    },
  }

  const result = await startOAuthSignIn(client, 'google', 'https://hireboard.example')

  assert.deepEqual(calls, [{ provider: 'google', options: { redirectTo: 'https://hireboard.example' } }])
  assert.equal(result.url, 'https://provider.example/oauth')
})

test('OAuth rejects unsupported providers and malformed redirects before contacting Supabase', async () => {
  let called = false
  const client = { auth: { signInWithOAuth: async () => { called = true; return { data: {}, error: null } } } }

  await assert.rejects(startOAuthSignIn(client, 'facebook', 'https://hireboard.example'), /not supported/)
  await assert.rejects(startOAuthSignIn(client, 'github', '/account'), /valid sign-in redirect URL/)
  assert.equal(called, false)
})

test('OAuth provider errors are returned to the caller', async () => {
  const client = { auth: { signInWithOAuth: async () => ({ data: null, error: new Error('Provider is not enabled') }) } }

  await assert.rejects(startOAuthSignIn(client, 'github', 'http://localhost:5173'), /Provider is not enabled/)
})
