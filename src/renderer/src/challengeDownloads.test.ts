import { describe, expect, it, vi, afterEach } from 'vitest'
import january from './januaryDailyChallenges.json'
import openings from './isDailyChallenges.json'
import { downloadChallenges, validateMonth } from './challengeDownloads'
import { shareLink, parseShareLink } from './shareLinks'
import { challengeToday } from './dailyChallenges'
const sample = {
  month: '2027-01',
  revision: 1,
  standard: january.calendar,
  is: openings.filter((d) => d.date.startsWith('2027-01')),
}
describe('published challenge months', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('accepts complete months and rejects gaps, unknown operators and invalid themes', () => {
    expect(validateMonth(sample).standard).toHaveLength(31)
    expect(() => validateMonth({ ...sample, is: sample.is.slice(1) })).toThrow()
    expect(() => validateMonth(sample, [])).toThrow('Required operators')
    expect(() =>
      validateMonth({ ...sample, is: sample.is.map((d) => ({ ...d, themeId: 'missing' })) }),
    ).toThrow()
  })
  it('blocks network downloads until the latest operator data is confirmed', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const checkOperatorUpdates = vi
      .fn()
      .mockResolvedValueOnce({ online: true, latest: {}, updateAvailable: true })
      .mockResolvedValueOnce({ online: false, message: 'offline' })
    vi.stubGlobal('window', { desktop: { checkOperatorUpdates } })
    await expect(downloadChallenges([])).rejects.toThrow('Update operator data first')
    await expect(downloadChallenges([])).rejects.toThrow('offline')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('routes both daily modes and all dispatch destinations', () => {
    for (const mode of ['Standard Mode', 'IS Opening', 'Draft Mode', 'Garrison'] as const) {
      const url = shareLink({ mode, generatedAt: new Date(), members: [] })
      expect(parseShareLink(new URL(url).hash)?.tab).toBe('squads')
      if (mode === 'IS Opening') expect(url.endsWith('/dispatch/is')).toBe(true)
    }
    for (const mode of ['is', 'standard'])
      expect(parseShareLink('#/daily/' + mode + '/2026-12-24')).toEqual({
        tab: 'daily',
        isMode: mode === 'is',
        date: '2026-12-24',
      })
    expect(parseShareLink('#/dispatch/unknown')).toBeNull()
  })
  it('changes day at the EN reset', () => {
    expect(challengeToday(new Date('2027-02-01T10:59:59Z'))).toBe('2027-01-31')
    expect(challengeToday(new Date('2027-02-01T11:00:00Z'))).toBe('2027-02-01')
  })
})
