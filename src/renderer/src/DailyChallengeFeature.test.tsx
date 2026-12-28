import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DailyChallengeFeature from './DailyChallengeFeature'
import DailyChallengeStage from './DailyChallengeStage'
import { initialChallengeDate, dailyChallenges, shiftChallengeDate } from './dailyChallenges'
import january from './januaryDailyChallenges.json'
import calendar from './decemberDailyChallenges.json'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'

describe('Standard Daily Challenge stage', () => {
  it.each(['Challenge', 'Adverse'])(
    'groups the %s badge with the stage ID before the optional name',
    (mode) => {
      const stage = dailyChallenges.find((entry) => entry.mode === mode)!
      const html = renderToStaticMarkup(<DailyChallengeStage challenge={stage} />)
      expect(html).toContain(
        '<span class="daily-challenge-stage-id">' +
          stage.stage +
          '<span class="daily-challenge-mode-pill">' +
          mode +
          '</span></span><small><span class="daily-challenge-scroll-text">',
      )
    },
  )

  it('places the encounter details between the map and the squad, with Zoom only in the viewer', () => {
    const stage = dailyChallenges.find((entry) => entry.stage === 'MB-8')!
    const render = (forImage: boolean) =>
      renderToStaticMarkup(
        <DailyChallengeStage challenge={stage} forImage={forImage}>
          <div aria-label="Challenge squad" />
        </DailyChallengeStage>,
      )
    const html = render(false)
    expect(html).toContain('Zoom MB-8 map')
    expect(html).not.toContain('daily-challenge-mode-pill')
    const order = [
      'daily-challenge-map-frame',
      'daily-challenge-condition',
      'Stage bosses',
      'Challenge squad',
    ].map((marker) => html.indexOf(marker))
    expect(order.every((index) => index >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    const image = render(true)
    expect(image).not.toContain('daily-challenge-scroll-text')
    expect(image).not.toContain('Zoom MB-8 map')
    expect(image).toContain('Stage bosses')
    expect(image).toContain('Challenge squad')
  })
})

describe('December Daily Challenge', () => {
  it('selects today during December and the latest unlocked challenge after the calendar ends', () => {
    expect(initialChallengeDate(new Date(Date.UTC(2026, 11, 18, 11)))).toBe('2026-12-18')
    expect(initialChallengeDate(new Date(Date.UTC(2027, 11, 18, 11)))).toBe('2027-01-31')
    expect(initialChallengeDate(new Date(Date.UTC(2026, 10, 30, 11)))).toBeNull()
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

  it('does not expose the first squad, sharing or completion before the first EN reset', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2026-12-01T17:59:59.999+07:00'))
      const html = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
      expect(html).toContain('18:00 Jakarta time')
      expect(html).not.toContain('Challenge squad')
      expect(html).not.toContain('Mark day completed')
      expect(html).not.toContain('Share Daily Challenge')
    } finally {
      vi.useRealTimers()
    }
  })

  it('renders the warning and stage above the shared card grid', () => {
    const html = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(html).toContain('Stage not cleared')
    expect(html.indexOf('aria-label="Mark day completed"')).toBeGreaterThan(-1)
    expect(html.indexOf('aria-label="Mark day completed"')).toBeLessThan(
      html.indexOf('Stage not cleared'),
    )
    expect(html.indexOf('aria-label="Selected stage"')).toBeLessThan(
      html.indexOf('aria-label="Challenge squad"'),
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
  vi.setSystemTime(new Date(Date.UTC(2026, 11, 31, 11)))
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
    vi.setSystemTime(new Date(Date.UTC(2026, 11, 31, 11)))
    const patriot = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(patriot).toContain('Chapter 7 - The Birth of Tragedy')
    expect(patriot).toContain('aria-label="Stage bosses"')
    expect(patriot).toContain('alt="Patriot"')
    vi.setSystemTime(new Date(Date.UTC(2026, 11, 7, 11)))
    const knights = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(knights).toContain('Corrupted Knight')
    expect(knights).toContain('Withered Knight')
    vi.setSystemTime(new Date(Date.UTC(2026, 11, 18, 11)))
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
  expect(initialChallengeDate(new Date(Date.UTC(2027, 0, 4, 11)))).toBe('2027-01-04')
  expect(shiftChallengeDate('2026-12-31', 1)).toBe('2027-01-01')
  expect(shiftChallengeDate('2027-01-01', -1)).toBe('2026-12-31')
})

it('renders January modifier conditions and omits the removed heading', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(Date.UTC(2027, 0, 13, 11)))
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
