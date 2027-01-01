import { economyBooks1101 } from '../test-support/releasedDraft'
import { expect, it } from 'vitest'
import {
  applyDraftAction,
  currentDraftOwnershipCapacity,
  evaluateDraftAction,
  startDraft,
} from './draft'
import {
  BUILT_IN_DRAFT_RULEBOOKS,
  visibleDraftRulebook,
  serializeDraftRulebook,
  deserializeDraftRulebook,
} from './draftRulebook'
import { resolveDraftRulebookExecution } from './draftRulebookExecution'
import type { Operator } from '../operators/operator'

const pool = Array.from({ length: 50 }, (_, i) => ({ id: 'test' + i, rarity: 4 }) as Operator)
it('only lists five current presets', () => {
  expect(BUILT_IN_DRAFT_RULEBOOKS.map((b) => b.identifier.name)).toEqual([
    'Simple Draft',
    'Simple Weighted',
    'Arknights Headhunting',
    'ZOOT Lax',
    'ZOOT Strict',
  ])
})
it.each(economyBooks1101)('matches the shipped $identifier.name', (original) => {
  const book = visibleDraftRulebook(original.identifier.id)
  expect(deserializeDraftRulebook(serializeDraftRulebook(book))).toEqual(book)
  expect(book.identifier).toEqual(original.identifier)
  const resolve = (b: typeof book) => resolveDraftRulebookExecution(b, pool, pool).configuration!
  const configuration = resolve(book)
  expect(configuration.pullDistribution).toEqual(original.generalRules.pullDistribution)
  expect(configuration.offerSize).toBe(original.generalRules.offerSize)
  expect(configuration.maxRounds).toBe(15)
  const charges = original.generalRules.actionRules.reroll.perDraftLimit!
  const points = ({ 2: 45, 3: 35, 4: 55 } as Record<number, number>)[charges]
  expect(configuration.economyRules.rarityCosts).toEqual({
    1: 7,
    2: 4,
    3: 3,
    4: 0,
    5: -6,
    6: -55,
  })
  expect(Object.keys(configuration.economyRules.operatorCostOverrides)).toHaveLength(142)
  expect(configuration.economyRules.operatorCostOverrides).toMatchObject({
    char_4235_thumpy: -40,
    char_1046_sbell2: -60,
    char_103_angel: -18,
  })
  const opts = { configuration, random: () => 0 }
  let s = startDraft(pool, 12, opts)
  expect(s.points).toBe(points)
  expect(currentDraftOwnershipCapacity(s)).toBe(12)
  const held = s.currentOfferIds[0]
  s = applyDraftAction(s, pool, { type: 'hold', operatorId: held }, opts)
  for (let i = 0; i < charges; i++) s = applyDraftAction(s, pool, { type: 'reroll' }, opts)
  expect(s).toMatchObject({ roundNumber: 2, points: points - 3, heldOperatorId: held })
  expect(evaluateDraftAction(s, pool, { type: 'reroll' }, opts).available).toBe(false)
  s = applyDraftAction(s, pool, { type: 'forfeit' }, opts)
  expect(s).toMatchObject({ roundNumber: 3, points: points + 2 })
  expect(currentDraftOwnershipCapacity(s)).toBe(11)
  s = applyDraftAction(s, pool, { type: 'pick', operatorId: s.currentOfferIds[0] }, opts)
  expect(s.points).toBe(points + 1)
  s = applyDraftAction(s, pool, { type: 'pick', operatorId: held }, opts)
  expect(s.points).toBe(points + 1)
  for (let i = 0; i < 9; i++) s = applyDraftAction(s, pool, { type: 'forfeit' }, opts)
  expect(s).toMatchObject({
    status: 'complete',
    completionReason: 'capacity-exhausted',
    points: points + 55,
  })
})
