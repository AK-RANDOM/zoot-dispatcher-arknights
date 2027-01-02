import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { dailyStoryLine } from './dailyStoryLines'
import { dailyChallenges } from './dailyChallenges'
import DailyChallengeStage from './DailyChallengeStage'
import { bundledMonths } from './challengeMonths'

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

it('shows the curator event and mode label above the stage', () => {
  const stage = bundledMonths.find((m) => m.month === '2026-12')!.standard[28]
  const html = renderToStaticMarkup(<DailyChallengeStage challenge={stage} />)
  expect(html).toContain('Side Story KA: ')
  expect(html.indexOf('Maria Nearl')).toBeLessThan(html.indexOf('<h3>'))
})
