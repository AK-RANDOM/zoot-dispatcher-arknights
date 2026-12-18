import { expect, it, vi } from 'vitest'
import { githubApiFetch } from './githubApiFetch'

it('authenticates only the exact GitHub API origin and preserves request headers', async () => {
  const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({}))
  const authenticated = githubApiFetch('test-token', fetchImpl)
  await authenticated('https://api.github.com/repos/example/repo/git/ref/heads/main', {
    headers: { 'User-Agent': 'test' },
  })
  const init = fetchImpl.mock.calls[0][1]!
  expect(new Headers(init.headers).get('Authorization')).toBe('Bearer test-token')
  expect(new Headers(init.headers).get('User-Agent')).toBe('test')
  expect(init.redirect).toBe('error')
  for (const url of [
    'https://raw.githubusercontent.com/example/file',
    'https://prts.wiki/api.php',
    'https://api.github.com.evil.invalid/path',
  ]) {
    await authenticated(url)
    expect(fetchImpl.mock.calls.at(-1)![1]).toBeUndefined()
  }
})
