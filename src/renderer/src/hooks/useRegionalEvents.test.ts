import { afterEach, expect, it, vi } from 'vitest'
import { loadRegionalEvents } from './useRegionalEvents'
import type { Operator } from '../../../shared/operators/operator'

afterEach(() => vi.unstubAllGlobals())

it('shares an event read for the same roster and keeps region, locale and replacement data separate', async () => {
  const read = vi.fn(async () => [])
  vi.stubGlobal('window', { desktop: { getGarrisonEvents: read } })
  const roster: Operator[] = []
  const first = loadRegionalEvents(roster, 'global', 'en')
  expect(loadRegionalEvents(roster, 'global', 'en')).toBe(first)
  await first
  expect(loadRegionalEvents(roster, 'global', 'en')).toBe(first)
  await loadRegionalEvents(roster, 'cn', 'en')
  await loadRegionalEvents(roster, 'global', 'jp')
  await loadRegionalEvents([...roster], 'global', 'en')
  expect(read.mock.calls).toEqual([
    ['global', 'en'],
    ['cn', 'en'],
    ['global', 'jp'],
    ['global', 'en'],
  ])
})

it('allows retry after a failed platform catalog read', async () => {
  const read = vi.fn(async () => []).mockRejectedValueOnce(new Error('Unavailable'))
  vi.stubGlobal('window', { desktop: { getGarrisonEvents: read } })
  const roster: Operator[] = []
  await expect(loadRegionalEvents(roster, 'cn', 'tw')).rejects.toThrow('Unavailable')
  await expect(loadRegionalEvents(roster, 'cn', 'tw')).resolves.toEqual([])
})
