import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DailyChallengeFeature, { initialChallengeDay } from './DailyChallengeFeature'
import calendar from './decemberDailyChallenges.json'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'

describe('December Daily Challenge', () => {
  it('selects today during December and the first challenge outside the month', () => {
    expect(initialChallengeDay(new Date(2026, 11, 18))).toBe(18)
    expect(initialChallengeDay(new Date(2027, 11, 18))).toBe(1)
    expect(initialChallengeDay(new Date(2026, 10, 30))).toBe(1)
  })

  it('has a complete calendar and mode conditions for every Challenge/Adverse stage', () => {
    expect(calendar.calendar).toHaveLength(31)
    calendar.calendar.forEach((entry, index) => {
      expect(entry.day).toBe(index + 1)
      expect(entry.date).toBe(`2026-12-${String(index + 1).padStart(2, '0')}`)
      expect(entry.squad.length).toBeGreaterThan(0)
      expect(dailyChallengeMapUrl(entry.map)).toBeTruthy()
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
