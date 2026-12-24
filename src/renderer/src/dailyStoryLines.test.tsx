import { expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { dailyStoryLine } from './dailyStoryLines'
import { dailyChallenges } from './dailyChallenges'
import DailyChallengeFeature from './DailyChallengeFeature'

it('provides a valid story-line icon for every published daily challenge', () => {
  for (const challenge of dailyChallenges) {
    const line = dailyStoryLine(challenge.eventTitle)
    expect(line?.code).toMatch(/^[A-Z]{2}$/)
    expect(line?.icon).toBeTruthy()
  }
})

it('uses the game story-map assignments for events and main chapters', () => {
  expect(dailyStoryLine('Maria Nearl')?.code).toBe('KA')
  expect(dailyStoryLine('Heart of Surging Flame')?.code).toBe('ST')
  expect(dailyStoryLine('Darknights Memoir')?.code).toBe('RL')
  expect(dailyStoryLine('Chapter 7 - The Birth of Tragedy')?.code).toBe('MS')
})

it('places the story-line icon before the requested subtitle text', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(Date.UTC(2026, 11, 7, 11)))
  try {
    const html = renderToStaticMarkup(<DailyChallengeFeature operators={[]} />)
    expect(html).toContain('Story Line KA: Maria Nearl')
    expect(html.indexOf('daily-challenge-story-icon')).toBeLessThan(
      html.indexOf('Story Line KA: Maria Nearl'),
    )
  } finally {
    vi.useRealTimers()
  }
})
