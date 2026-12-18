import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DailyChallengeCalendar, { challengeWeek } from './DailyChallengeCalendar'

describe('Daily Challenge week navigation', () => {
  it('centers the viewed day between the previous and next three dates', () => {
    const week = challengeWeek(18)
    expect(week.map((entry) => entry.day)).toEqual([15, 16, 17, 18, 19, 20, 21])
    expect(week[3].weekday).toBe('Friday')
    expect(week[3].label).toBe('18 Dec')
  })

  it('disables dates outside the available calendar across both month boundaries', () => {
    expect(challengeWeek(1).map((entry) => entry.available)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ])
    expect(challengeWeek(31).map((entry) => entry.available)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
      false,
    ])
    expect(challengeWeek(31)[4].label).toBe('1 Jan')
  })

  it('renders seven day boxes, selected state and calendar/arrow controls', () => {
    const html = renderToStaticMarkup(<DailyChallengeCalendar day={18} onChange={() => {}} />)
    expect(html.match(/<strong>/g)).toHaveLength(7)
    expect(html).toContain('aria-current="date"')
    expect(html).toContain('Previous day')
    expect(html).toContain('Next day')
    expect(html).toContain('Choose challenge date')
    expect(html).toContain('aria-expanded="false"')
  })
})
