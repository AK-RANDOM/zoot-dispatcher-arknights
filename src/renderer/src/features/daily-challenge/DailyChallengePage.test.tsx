import DailyChallengeSquad from './DailyChallengeSquad'
import { isDailyDates } from './dailyISStarter'
import { bundledMonths } from './challengeMonths'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DailyChallengePage from './DailyChallengePage'
import DailyChallengeStage from './DailyChallengeStage'
import { initialChallengeDate, dailyChallenges, shiftChallengeDate } from './dailyChallenges'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'

const december = dailyChallenges.filter((day) => day.date.startsWith('2026-12'))
const january = dailyChallenges.filter((day) => day.date.startsWith('2027-01'))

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
          '<button type="button" class="daily-condition-info"',
      )
    },
  )

  it('places the encounter details between the map and the squad, with Zoom only in the viewer', () => {
    const stage = bundledMonths.flatMap((m) => m.standard).find((entry) => entry.stage === 'MB-8')!
    const render = (forImage: boolean) =>
      renderToStaticMarkup(
        <DailyChallengeStage challenge={stage} forImage={forImage}>
          <div aria-label="Challenge squad" />
        </DailyChallengeStage>,
      )
    const html = render(false)
    expect(html).toContain('Zoom MB-8 map')
    expect(html).not.toContain('daily-challenge-mode-pill')
    const order = ['daily-challenge-map-frame', 'daily-challenge-condition', 'Challenge squad'].map(
      (marker) => html.indexOf(marker),
    )
    expect(order.every((index) => index >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    const image = render(true)
    expect(image).not.toContain('scroll-text-line')
    expect(image).not.toContain('Zoom MB-8 map')
    expect(image).not.toContain('Stage bosses')
    expect(image).toContain('Challenge squad')
  })
})

describe('January Daily Challenge', () => {
  it('selects today during January and the latest unlocked challenge after the calendar ends', () => {
    expect(initialChallengeDate(new Date(Date.UTC(2027, 0, 1, 11)))).toBe('2027-01-01')
    expect(initialChallengeDate(new Date(Date.UTC(2027, 11, 18, 11)))).toBe('2027-01-31')
    expect(initialChallengeDate(new Date(Date.UTC(2026, 10, 30, 11)))).toBeNull()
  })

  it('starts both calendars at the same reset and retains unused days', () => {
    expect(initialChallengeDate(new Date('2027-01-01T10:59:59.999Z'))).toBeNull()
    expect(december).toHaveLength(0)
    expect(january[0].date).toBe('2027-01-01')
    expect(isDailyDates.slice(0, 31)).toEqual(dailyChallenges.map((d) => d.date))
    expect(bundledMonths.find((m) => m.month === '2026-12')!.standard).toHaveLength(31)
  })

  it('has a complete calendar and mode conditions for every Challenge/Adverse stage', () => {
    expect(january).toHaveLength(31)
    january.forEach((entry, index) => {
      expect(entry.day).toBe(index + 1)
      expect(entry.date).toBe(`2027-01-${String(index + 1).padStart(2, '0')}`)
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
      vi.setSystemTime(new Date('2027-01-01T17:59:59.999+07:00'))
      const html = renderToStaticMarkup(<DailyChallengePage operators={[]} />)
      expect(html).toContain('18:00 Jakarta time')
      expect(html).not.toContain('Challenge squad')
      expect(html).not.toContain('Mark day completed')
      expect(html).not.toContain('Share Daily Challenge')
    } finally {
      vi.useRealTimers()
    }
  })

  it('renders the warning and stage above the shared card grid', () => {
    const html = renderToStaticMarkup(<DailyChallengePage operators={[]} />)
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
    expect(html).not.toContain('3-star clear / no leaks')
    expect(html).not.toContain('Provisional E2 level 60')
    expect(html).toMatch(/daily-challenge-condition|daily-condition-info/)
    expect(html).toContain('daily-challenge-map')
  })
})

it('keeps regular stage hints and chapter names while hiding boss artwork', () => {
  const archived = bundledMonths.find((m) => m.month === '2026-12')!.standard[30]
  expect(archived.bosses.length).toBeGreaterThan(0)
  const html = renderToStaticMarkup(<DailyChallengeStage challenge={archived} />)
  expect(html).toContain('Chapter 7 - The Birth of Tragedy')
  expect(html).toContain('Regular Stage')
  expect(html).toContain('No additional condition added')
  expect(html).not.toContain('Stage bosses')
  expect(html).not.toContain('alt="Patriot"')
})

it('includes all January dates with maps, bosses, conditions and selected modifiers', () => {
  expect(dailyChallenges).toHaveLength(31)
  expect(new Set(dailyChallenges.map((entry) => entry.date)).size).toBe(31)
  expect(january).toHaveLength(31)
  for (const entry of january) {
    expect(entry.squad.length).toBeGreaterThan(0)
    expect(entry.squad.length).toBeLessThanOrEqual(12)
    expect(dailyChallengeMapUrl(entry.map)).toBeTruthy()
    entry.bosses.forEach((boss) => expect(dailyChallengeBossUrl(boss.artwork)).toBeTruthy())
    if (entry.mode === 'Challenge' || entry.mode === 'Adverse') expect(entry.condition).toBeTruthy()
  }
  expect(january[12].modifiers).toHaveLength(2)
  expect(january[21].modifiers).toHaveLength(2)
  expect(initialChallengeDate(new Date(Date.UTC(2027, 0, 4, 11)))).toBe('2027-01-04')
  expect(shiftChallengeDate('2026-12-31', 1)).toBe('2027-01-01')
  expect(shiftChallengeDate('2027-01-01', -1)).toBe('2026-12-31')
})

it('renders January modifier conditions and omits the removed heading', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(Date.UTC(2027, 0, 13, 11)))
  try {
    const html = renderToStaticMarkup(<DailyChallengePage operators={[]} />)
    expect(html).toContain('15-10')
    expect(html).toContain('Guard Operators cannot be deployed')
    expect(html).toContain('Level 2 B')
    expect(html).not.toContain('daily-challenge-heading')
  } finally {
    vi.useRealTimers()
  }
})

it('shows locked cards in unused Standard daily positions', () => {
  const challenge = { ...january[0], squad: [] }
  const html = renderToStaticMarkup(<DailyChallengeSquad challenge={challenge} operators={[]} />)
  expect(html.match(/aria-label="Squad slot \d+ locked"/g)).toHaveLength(12)
  expect(html).toContain('Locked')
})
