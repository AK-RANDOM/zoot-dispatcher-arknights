import { expect, it } from 'vitest'
import {
  SIMPLE_WEIGHTED_DRAFT_RULEBOOK,
  ARKNIGHTS_HEADHUNTING_DRAFT_RULEBOOK,
  DEV_LAX_DRAFT_RULEBOOK,
  DEV_STRICT_DRAFT_RULEBOOK,
  STANDARD_DRAFT_RULEBOOK,
} from '../../../../../shared/draft/draftRulebook'
import { resolveDraftEngineConfiguration } from '../../../../../shared/draft/draft'
import { draftSetupSummary } from './draftSetupSummary'

it.each([
  [SIMPLE_WEIGHTED_DRAFT_RULEBOOK, 'No Economy, Pick 1 of 4, 6% 6★ rate'],
  [ARKNIGHTS_HEADHUNTING_DRAFT_RULEBOOK, '55 starting points, Pick 1 of 5, 2% 6★ rate'],
  [DEV_LAX_DRAFT_RULEBOOK, '70 starting points, Pick 1 of 4, 15% 6★ rate'],
  [DEV_STRICT_DRAFT_RULEBOOK, '45 starting points, Pick 1 of 3, 10% 6★ rate'],
] as const)('summarizes %s from the actual preset rules', (rulebook, expected) => {
  expect(draftSetupSummary(rulebook, [])).toBe(expected)
})

it('uses resolved configuration values instead of stale preset defaults', () => {
  const configuration = resolveDraftEngineConfiguration({
    configuration: {
      offerSize: 1,
      economyRules: { enabled: true, startingPoints: 1 },
      pullDistribution: { type: 'arknights' },
    },
  })
  expect(draftSetupSummary(STANDARD_DRAFT_RULEBOOK, [], configuration)).toBe(
    '1 starting point, Pick 1 of 1, 2% 6★ rate',
  )
})

it('labels equal-probability drafts as uniform regardless of pool composition', () => {
  expect(draftSetupSummary(STANDARD_DRAFT_RULEBOOK, [{ rarity: 6 }, { rarity: 5 }])).toBe(
    'No Economy, Pick 1 of 3, uniform rate',
  )
  expect(draftSetupSummary(STANDARD_DRAFT_RULEBOOK, [])).toBe(
    'No Economy, Pick 1 of 3, uniform rate',
  )
})
