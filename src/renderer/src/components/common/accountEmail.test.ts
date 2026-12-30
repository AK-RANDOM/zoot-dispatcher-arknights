import { afterEach, expect, it, vi } from 'vitest'
import { accountEmailFor, forgetAccountEmail, rememberAccountEmail } from './accountEmail'

const account = {
  server: 'en',
  uid: '42',
  fetchedAt: '2026-12-28T00:00:00Z',
} as const
afterEach(() => vi.unstubAllGlobals())

it('only prefills the last synced account and removes the address on unlink', () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  })
  expect(accountEmailFor(account)).toBe('')
  rememberAccountEmail(account, ' Doctor@example.invalid ')
  expect(accountEmailFor(account)).toBe('Doctor@example.invalid')
  expect(accountEmailFor({ ...account, server: 'jp' })).toBe('')
  expect(accountEmailFor({ ...account, uid: '43' })).toBe('')
  expect(accountEmailFor({ ...account, fetchedAt: '2026-12-29T00:00:00Z' })).toBe('')
  forgetAccountEmail()
  expect(data.size).toBe(0)
  expect(accountEmailFor(account)).toBe('')
})

it('does not block account actions when storage is unavailable', () => {
  vi.stubGlobal('localStorage', undefined)
  rememberAccountEmail(account, 'doctor@example.invalid')
  expect(accountEmailFor(account)).toBe('')
  forgetAccountEmail()
})
