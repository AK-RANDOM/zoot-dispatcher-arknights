import { expect, it } from 'vitest'
import { historyTestPool } from '../../../test-support/squadHistoryFixtures'
import {
  getDraftOperatorCostForStateWithConfiguration,
  resolveDraftConfiguration,
} from '../../../../../shared/draft/draft'
import { BUILT_IN_DRAFT_PRICING_PROFILES } from '../../../../../shared/draft/draftPricingProfile'
import {
  ARKNIGHTS_HEADHUNTING_DRAFT_RULEBOOK,
  DEV_LAX_DRAFT_RULEBOOK,
  DEV_STRICT_DRAFT_RULEBOOK,
} from '../../../../../shared/draft/draftRulebook'
import { resolveDraftRulebookExecution } from '../../../../../shared/draft/draftRulebookExecution'
import { groupOperatorsByPrice } from './DraftOperatorPrices'

it('lists only prices different from rarity defaults and ignores squad interactions', () => {
  const [anchor, discounted, same, free, rebate] = historyTestPool
  const rules = resolveDraftConfiguration({
    economyRules: {
      enabled: true,
      rarityCosts: { 4: -7 },
      operatorCostOverrides: {
        [discounted.id]: -4,
        [same.id]: -7,
        [free.id]: 0,
        [rebate.id]: 3,
      },
    },
    interactions: [
      {
        id: 'discount',
        type: 'anchor',
        sourceOperatorIds: [anchor.id],
        targetOperatorIds: [discounted.id],
        modifier: 2,
      },
    ],
  })
  expect(
    getDraftOperatorCostForStateWithConfiguration(
      discounted,
      { draftedOperatorIds: [anchor.id] },
      rules,
    ),
  ).toBe(-2)
  const all = groupOperatorsByPrice(historyTestPool, rules, false)
  expect(all.flatMap((group) => group.operators)).toHaveLength(historyTestPool.length)
  const groups = groupOperatorsByPrice(historyTestPool, rules)
  expect(groups.map(({ label, operators }) => [label, operators])).toEqual([
    ['Spend 4 points', [discounted]],
    ['Free', [free]],
    ['Gain 3 points', [rebate]],
  ])
})

it.each([ARKNIGHTS_HEADHUNTING_DRAFT_RULEBOOK, DEV_LAX_DRAFT_RULEBOOK, DEV_STRICT_DRAFT_RULEBOOK])(
  'prices Morpheus and both Pramanix forms in $identifier.name',
  (preset) => {
    const operators = [
      { ...historyTestPool[0], id: 'char_4152_morphs', rarity: 6 as const },
      { ...historyTestPool[1], id: 'char_1046_sbell2', rarity: 6 as const },
      { ...historyTestPool[2], id: 'char_174_slbell', rarity: 5 as const },
    ]
    const { configuration } = resolveDraftRulebookExecution(
      preset,
      operators,
      operators,
      BUILT_IN_DRAFT_PRICING_PROFILES,
    )
    expect(configuration).not.toBeNull()
    expect(
      operators.map((op) =>
        getDraftOperatorCostForStateWithConfiguration(
          op,
          { draftedOperatorIds: [] },
          configuration!,
        ),
      ),
    ).toEqual([-60, -55, -7])
    expect(groupOperatorsByPrice(operators, configuration!).map((group) => group.label)).toEqual([
      'Spend 60 points',
      'Spend 55 points',
    ])
  },
)

it('filters six-stars against the displayed 14-point price without changing their costs', () => {
  const [first, second, third] = historyTestPool
  const sixStars = [first, second, third].map((op) => ({
    ...op,
    rarity: 6 as const,
  }))
  const rules = resolveDraftConfiguration({
    economyRules: {
      enabled: true,
      rarityCosts: { 6: -55 },
      operatorCostOverrides: { [first.id]: -14, [second.id]: -60 },
    },
  })
  const prices = (only: boolean) =>
    groupOperatorsByPrice(sixStars, rules, only).map(({ label, operators }) => [
      label,
      operators[0].id,
    ])
  const nonStandard = [
    ['Spend 60 points', second.id],
    ['Spend 55 points', third.id],
  ]
  expect(prices(true)).toEqual(nonStandard)
  expect(prices(false)).toEqual([...nonStandard, ['Spend 14 points', first.id]])
})
