import { describe, expect, it } from 'vitest'
import type { Operator } from '../operators/operator'
import {
  applyDraftAction,
  currentDraftOwnershipCapacity,
  evaluateDraftActionPreflight,
  hasDraftValidContinuation,
  getDraftActionAvailability,
  startDraft,
  type DraftEngineOptions,
} from './draft'

function operator(id: string): Operator {
  return {
    id,
    name: id,
    rarity: 6,
    class: 'Guard',
    subclass: { id: 'lord', name: 'Lord' },
    faction: { main: 'rhodes', affiliations: ['rhodes'] },
    availableOn: { cn: true, global: true },
    release: {
      cn: { date: '2024-01-01', yearGroup: 5 },
      global: { date: '2024-01-01', yearGroup: 5 },
    },
    acquisition: { family: 'standard', group: null },
    collaboration: null,
    alterGroup: null,
    mandatoryExclusivityGroup: null,
    imageFile: `operators/${id}.png`,
  }
}

function roster(size: number): Operator[] {
  return Array.from({ length: size }, (_, index) => operator(`char_${index + 1}`))
}

const pool = roster(60)
const options: DraftEngineOptions = {
  random: () => 0,
  actionRules: { hold: { enabled: true }, forfeit: { enabled: true }, reroll: { charges: 3 } },
}

describe('Draft actions', () => {
  it('leaves optional actions disabled without rules', () => {
    const s = startDraft(pool, 3)
    for (const action of [
      { type: 'reroll' },
      { type: 'forfeit' },
      { type: 'hold', operatorId: s.currentOfferIds[0] },
    ] as const)
      expect(getDraftActionAvailability(s, action).available).toBe(false)
  })
  it('allows consecutive rerolls, excludes the old offers and never consumes a round', () => {
    let s = startDraft(pool, 3, options)
    const seen = new Set<string>()
    for (let i = 3; i > 0; i--) {
      expect(s.rerollsRemaining).toBe(i)
      s.currentOfferIds.forEach((id) => seen.add(id))
      s = applyDraftAction(s, pool, { type: 'reroll' }, options)
      expect(s.roundNumber).toBe(1)
      expect(s.currentOfferIds.every((id) => !seen.has(id))).toBe(true)
    }
    expect(s.rerollsRemaining).toBe(0)
    expect(() => applyDraftAction(s, pool, { type: 'reroll' }, options)).toThrow(/per-draft-limit/)
    expect(s.history.map((e) => e.type)).toEqual([
      'offer',
      'action',
      'offer',
      'action',
      'offer',
      'action',
      'offer',
    ])
  })
  it('holds for a round and releases without changing the next offer', () => {
    let s = startDraft(pool, 3, options)
    const id = s.currentOfferIds[0]
    s = applyDraftAction(s, pool, { type: 'hold', operatorId: id }, options)
    expect(s.roundNumber).toBe(2)
    expect(s.currentOfferIds).not.toContain(id)
    expect(currentDraftOwnershipCapacity(s)).toBe(3)
    expect(() =>
      applyDraftAction(s, pool, { type: 'hold', operatorId: s.currentOfferIds[0] }, options),
    ).toThrow(/occupied/)
    const released = applyDraftAction(s, pool, { type: 'release-hold' }, options)
    expect(released).toMatchObject({
      heldOperatorId: null,
      currentOfferIds: s.currentOfferIds,
      roundNumber: 2,
    })
    expect(released.history.at(-1)).toMatchObject({ action: 'release-hold', operatorId: id })
  })
  it.each([1, 2, 6, 12])('forfeits exactly one of %i open slots at a time', (target) => {
    let s = startDraft(pool, target, options)
    for (let slots = target; slots > 0; slots--) {
      expect(currentDraftOwnershipCapacity(s)).toBe(slots)
      expect(hasDraftValidContinuation(s, pool, options)).toBe(true)
      expect(evaluateDraftActionPreflight(s, pool, { type: 'forfeit' }, options)).toMatchObject({
        available: true,
        terminalAfterAction: false,
      })
      s = applyDraftAction(s, pool, { type: 'forfeit' }, options)
    }
    expect(s).toMatchObject({
      status: 'complete',
      completedRounds: target,
      completionReason: 'capacity-exhausted',
    })
    expect(hasDraftValidContinuation(s, pool, options)).toBe(false)
  })
  it('ends after a held purchase consumes the last slot', () => {
    let s = startDraft(pool, 2, options)
    const id = s.currentOfferIds[1]
    s = applyDraftAction(s, pool, { type: 'hold', operatorId: id }, options)
    s = applyDraftAction(s, pool, { type: 'forfeit' }, options)
    s = applyDraftAction(s, pool, { type: 'pick', operatorId: id }, options)
    expect(s).toMatchObject({
      heldOperatorId: null,
      draftedOperatorIds: [id],
      completionReason: 'capacity-exhausted',
      completedRounds: 3,
    })
  })
})
