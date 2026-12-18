import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DailyChallengeFeature from './DailyChallengeFeature'
import { initialChallengeDate, dailyChallenges, shiftChallengeDate } from './dailyChallenges'
import january from './januaryDailyChallenges.json'
import calendar from './decemberDailyChallenges.json'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'

describe('December Daily Challenge', () => {
  it('selects today during December and the first challenge outside the month', () => {
    expect(initialChallengeDate(new Date(2026, 11, 18))).toBe('2026-12-18')
    expect(initialChallengeDate(new Date(2027, 11, 18))).toBe('2026-12-01')
    expect(initialChallengeDate(new Date(2026, 10, 30))).toBe('2026-12-01')
  })

  it('has a complete calendar and mode conditions for every Challenge/Adverse stage', () => {
    expect(calendar.calendar).toHaveLength(31)
    calendar.calendar.forEach((entry, index) => {
      expect(entry.day).toBe(index + 1)
      expect(entry.date).toBe(`2026-12-${String(index + 1).padStart(2, '0')}`)
      expect(entry.squad.length).toBeGreaterThan(0)
      expect(dailyChallengeMapUrl(entry.map)).toBeTruthy()
      entry.bosses.forEach((boss) => expect(dailyChallengeBossUrl(boss.artwork)).toBeTruthy())
      expect(new Set(entry.squad.map((member) => member.id)).size).toBe(entry.squad.length)
      if (entry.mode === 'Challenge' || entry.mode === 'Adverse') {
        expect(entry.condition).toBeTruthy()
      }
    })
  })

  it('renders the exact warning and stage below the shared card grid', () => {
    const html = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(html).toContain('The stage is not extensively tested, it might be impossible to clear')
    expect(html.indexOf('aria-label="Challenge squad"')).toBeLessThan(
      html.indexOf('aria-label="Selected stage"'),
    )
    expect(html).toContain('Operator data unavailable')
    expect(html).not.toContain('undefined')
    expect(html.match(/class="squad-slot"/g)).toHaveLength(12)
    expect(html).not.toContain(calendar.objective)
    expect(html).not.toContain(calendar.investment)
    expect(html).toContain('daily-challenge-condition')
    expect(html).toContain('daily-challenge-map')
  })
})

it('shows regular stages in a blue notice without flavor text or skill requirements', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 31))
  try {
    const html = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(html).toContain('Regular Stage')
    expect(html).toContain('No additional condition added')
    expect(html).toContain('daily-challenge-condition--regular')
    expect(html).not.toContain('Required skills and modules')
    expect(html).not.toContain('daily-challenge-description')
    expect(html).not.toContain('Challenge Mode condition')
  } finally {
    vi.useRealTimers()
  }
})

it('uses Garrison chapter names and shows boss artwork only for boss encounters', () => {
  vi.useFakeTimers()
  try {
    vi.setSystemTime(new Date(2026, 11, 31))
    const patriot = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(patriot).toContain('Chapter 7 - The Birth of Tragedy')
    expect(patriot).toContain('aria-label="Stage bosses"')
    expect(patriot).toContain('alt="Patriot"')
    vi.setSystemTime(new Date(2026, 11, 7))
    const knights = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(knights).toContain('Corrupted Knight')
    expect(knights).toContain('Withered Knight')
    vi.setSystemTime(new Date(2026, 11, 18))
    expect(renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)).not.toContain(
      'Stage bosses',
    )
  } finally {
    vi.useRealTimers()
  }
})

it('includes all January dates with maps, bosses, conditions and selected modifiers', () => {
  expect(dailyChallenges).toHaveLength(62)
  expect(new Set(dailyChallenges.map((entry) => entry.date)).size).toBe(62)
  expect(january.calendar).toHaveLength(31)
  for (const entry of january.calendar) {
    expect(entry.squad.length).toBeGreaterThan(0)
    expect(entry.squad.length).toBeLessThanOrEqual(12)
    expect(dailyChallengeMapUrl(entry.map)).toBeTruthy()
    entry.bosses.forEach((boss) => expect(dailyChallengeBossUrl(boss.artwork)).toBeTruthy())
    if (entry.mode === 'Challenge' || entry.mode === 'Adverse') expect(entry.condition).toBeTruthy()
  }
  expect(january.calendar[12].modifiers).toHaveLength(2)
  expect(january.calendar[21].modifiers).toHaveLength(2)
  expect(initialChallengeDate(new Date(2027, 0, 4))).toBe('2027-01-04')
  expect(shiftChallengeDate('2026-12-31', 1)).toBe('2027-01-01')
  expect(shiftChallengeDate('2027-01-01', -1)).toBe('2026-12-31')
})

it('renders January modifier conditions and omits the removed heading', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2027, 0, 13))
  try {
    const html = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(html).toContain('15-10')
    expect(html).toContain('Guard Operators cannot be deployed')
    expect(html).toContain('Level 2 B')
    expect(html).not.toContain('daily-challenge-heading')
  } finally {
    vi.useRealTimers()
  }
})
