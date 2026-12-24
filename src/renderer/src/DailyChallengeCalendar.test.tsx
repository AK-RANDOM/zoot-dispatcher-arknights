import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DailyChallengeCalendar, { challengeWeek, calendarMonth } from './DailyChallengeCalendar'

describe('Daily Challenge week navigation', () => {
  it('can preview future openings without moving the today marker', () => {
    const render = (availableThrough?: string) =>
      renderToStaticMarkup(
        <DailyChallengeCalendar
          date="2026-12-31"
          today="2026-12-31"
          dates={['2026-12-31', '2027-01-01']}
          availableThrough={availableThrough}
          onChange={() => {}}
        />,
      )
    expect(render()).toContain('aria-label="Next day" disabled')
    const preview = render('2027-01-31')
    expect(preview).not.toContain('aria-label="Next day" disabled')
    expect(preview).toContain('aria-current="date"')
    expect(preview).not.toContain('Unlocks at')
  })

  it('centers the viewed day between the previous and next three dates', () => {
    const week = challengeWeek('2026-12-18', '2027-01-31')
    expect(week.map((entry) => entry.day)).toEqual([15, 16, 17, 18, 19, 20, 21])
    expect(week[3].weekday).toBe('Friday')
    expect(week[3].label).toBe('18 Dec')
  })

  it('disables dates outside the available calendar across both month boundaries', () => {
    expect(challengeWeek('2026-12-01', '2027-01-31').map((entry) => entry.available)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ])
    expect(challengeWeek('2026-12-31', '2027-01-31').map((entry) => entry.available)).toEqual(
      Array(7).fill(true),
    )
    expect(challengeWeek('2027-01-31', '2027-01-31').map((entry) => entry.available)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
      false,
    ])
    expect(challengeWeek('2026-12-31', '2027-01-31')[4].label).toBe('1 Jan')
  })

  it('unlocks the next date at 18:00 Jakarta time across the year boundary', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2027-01-01T17:59:59.999+07:00'))
      const render = () =>
        renderToStaticMarkup(<DailyChallengeCalendar date="2026-12-31" onChange={() => {}} />)
      expect(challengeWeek('2026-12-31').map((entry) => entry.available)).toEqual([
        true,
        true,
        true,
        true,
        false,
        false,
        false,
      ])
      expect(render()).toContain('aria-label="Next day" disabled')
      vi.advanceTimersByTime(1)
      expect(challengeWeek('2026-12-31').map((entry) => entry.available)).toEqual([
        true,
        true,
        true,
        true,
        true,
        false,
        false,
      ])
      expect(render()).not.toContain('aria-label="Next day" disabled')
    } finally {
      vi.useRealTimers()
    }
  })

  it('renders seven day boxes, selected state and calendar/arrow controls', () => {
    const html = renderToStaticMarkup(
      <DailyChallengeCalendar date="2026-12-18" onChange={() => {}} />,
    )
    expect(html.match(/<strong>/g)).toHaveLength(7)
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Previous day')
    expect(html).toContain('Next day')
    expect(html).toContain('Choose challenge date')
    expect(html).toContain('aria-expanded="false"')
  })
})

it('marks today independently from the selected date and never reuses last year’s date', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(Date.UTC(2026, 11, 18, 11)))
  try {
    for (const day of [18, 19]) {
      const html = renderToStaticMarkup(
        <DailyChallengeCalendar date={'2026-12-' + day} onChange={() => {}} />,
      )
      expect(html).toContain('daily-challenge-today')
      expect(html).toContain('daily-challenge-today-icon')
      expect(html).not.toContain('<small')
      expect(html.match(/aria-current="date"/g)).toHaveLength(1)
    }
    vi.setSystemTime(new Date(Date.UTC(2027, 11, 18, 11)))
    expect(
      renderToStaticMarkup(<DailyChallengeCalendar date="2026-12-18" onChange={() => {}} />),
    ).not.toContain('daily-challenge-today')
  } finally {
    vi.useRealTimers()
  }
})

it('builds month grids with correct weekdays, lengths and year rollover', () => {
  const december = calendarMonth(new Date(Date.UTC(2026, 11, 1, 11)).getTime())
  expect(december.label).toBe('December 2026')
  expect(december.offset).toBe(1)
  expect(december.dates).toHaveLength(31)
  expect(calendarMonth(december.next).label).toBe('January 2027')
  expect(calendarMonth(new Date(2028, 1, 1).getTime()).dates).toHaveLength(29)
})
