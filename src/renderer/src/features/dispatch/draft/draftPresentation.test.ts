import { expect, it } from 'vitest'
import { historyTestPool as pool } from '../../../test-support/squadHistoryFixtures'
import {
  applyDraftAction,
  startDraft,
  resolveDraftConfiguration,
} from '../../../../../shared/draft/draft'
import {
  draftEconomyValue,
  draftRerollLabel,
  resolveDraftOperatorPresentation,
  resolveDraftSquadPresentation,
  resolveDraftStatusPresentation,
} from './draftPresentation'
const configuration = resolveDraftConfiguration({
  offerSize: 2,
  actionRules: { hold: { enabled: true }, reroll: { charges: 2 }, forfeit: { enabled: true } },
  economyRules: { enabled: true, startingPoints: 30, holdUpkeep: -1, rarityCosts: { 4: -3 } },
})
const opts = { configuration, random: () => 0 }
it('displays net pick prices and never double charges the held purchase', () => {
  const s = applyDraftAction(
    startDraft(pool, 12, opts),
    pool,
    { type: 'hold', operatorId: pool[0].id },
    opts,
  )
  for (const op of pool.filter(
    (o) => s.currentOfferIds.includes(o.id) || o.id === s.heldOperatorId,
  )) {
    const presentation = resolveDraftOperatorPresentation(s, pool, op, configuration)
    const price = op.id === s.heldOperatorId ? -3 : -4
    expect(presentation.price).toEqual(draftEconomyValue(price))
    expect(applyDraftAction(s, pool, presentation.pick.action, opts).points).toBe(s.points + price)
  }
})
it('shows remaining charges after reroll and fewer available slots after forfeit', () => {
  let s = startDraft(pool, 12, opts)
  for (let i = 2; i > 0; i--) {
    expect(draftRerollLabel(s).detail).toContain(i + ' left')
    s = applyDraftAction(s, pool, { type: 'reroll' }, opts)
  }
  expect(draftRerollLabel(s).title).toBe('No rerolls left')
  s = applyDraftAction(s, pool, { type: 'forfeit' }, opts)
  expect(resolveDraftStatusPresentation(s, 12).targetSize).toBe(11)
  const slots = resolveDraftSquadPresentation(s).slots
  expect(slots).toHaveLength(12)
  expect(slots.filter((slot) => slot.state === 'valid')).toHaveLength(11)
  expect(slots.at(-1)?.state).toBe('invalid')
})
