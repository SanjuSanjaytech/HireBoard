const OAUTH_PROVIDERS = new Set(['google', 'github'])

export async function startOAuthSignIn(client, provider, redirectTo) {
  if (!client?.auth?.signInWithOAuth) throw new Error('Account service is not configured.')
  if (!OAUTH_PROVIDERS.has(provider)) throw new Error('This sign-in provider is not supported.')
  if (typeof redirectTo !== 'string' || !/^https?:\/\//i.test(redirectTo)) {
    throw new Error('A valid sign-in redirect URL is required.')
  }

  const { data, error } = await client.auth.signInWithOAuth({
    provider,
    options: { redirectTo },
  })
  if (error) throw error
  return data
}
