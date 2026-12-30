import { it, expect } from 'vitest'
import { readBundledMonth, bundledMonths } from './challengeMonths'
import { resolveStage, stages } from '../../../../shared/stages/stageCatalog'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'
import january from './months/2027-01.json'
import december from './months/2026-12.json'

it('pairs Standard and IS Starter by month, including the December launch exception', () => {
  expect(
    bundledMonths.slice(0, 2).map(({ month, standard, is }) => [month, standard.length, is.length]),
  ).toEqual([
    ['2026-12', 31, 9],
    ['2027-01', 31, 31],
  ])
  const path = './months/2027-01.json'
  expect(() => readBundledMonth(path, december)).toThrow('Invalid bundled calendar')
  expect(() => readBundledMonth(path, { ...january, is: january.is.slice(1) })).toThrow()
  expect(() =>
    readBundledMonth(path, {
      ...january,
      standard: [...january.standard].reverse(),
    }),
  ).toThrow()
})

it('keeps operator names and stage metadata out of monthly records', () => {
  for (const entry of [...december.standard, ...january.standard]) {
    expect(entry.squad.every((id) => typeof id === 'string')).toBe(true)
    expect(
      Object.keys(entry).every((key) => ['date', 'stageId', 'squad', 'modifierIds'].includes(key)),
    ).toBe(true)
  }
})

it('resolves each catalog asset and scopes choices to their stage and group', () => {
  for (const [key, stage] of stages) {
    expect(dailyChallengeMapUrl(stage.map), key).toBeTruthy()
    for (const boss of stage.bosses) expect(dailyChallengeBossUrl(boss.artwork), key).toBeTruthy()
    const choices = stage.modifiers ?? []
    expect(new Set(choices.map((choice) => choice.id)).size).toBe(choices.length)
  }
  const stageId = january.standard[12].stageId
  expect(resolveStage(stageId).modifiers).toEqual([])
  expect(resolveStage(stageId, ['1b', '2a']).modifiers.map((m) => m.id)).toEqual(['1b', '2a'])
  expect(() => resolveStage('missing')).toThrow('Unknown stage')
  expect(() => resolveStage(stageId, ['missing'])).toThrow('Invalid modifier')
  expect(() => resolveStage(stageId, ['1a', '1b'])).toThrow('Invalid modifier')
  expect(() => resolveStage(january.standard[0].stageId, ['1a'])).toThrow('Invalid modifier')
})
