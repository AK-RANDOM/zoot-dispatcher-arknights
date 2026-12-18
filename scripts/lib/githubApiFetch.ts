/** Authenticate GitHub API lookups without forwarding the token to raw data or wiki hosts. */
export function githubApiFetch(token?: string, fetchImpl: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    if (!token || url.origin !== 'https://api.github.com') return fetchImpl(input, init)
    const headers = new Headers(input instanceof Request ? input.headers : undefined)
    new Headers(init?.headers).forEach((value, key) => headers.set(key, value))
    headers.set('Authorization', `Bearer ${token}`)
    // Prevent an API redirect from forwarding credentials to another host.
    return fetchImpl(input, { ...init, headers, redirect: 'error' })
  }
}
