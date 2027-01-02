import { describe, expect, it } from 'vitest'
import type { Operator } from '../operators/operator'
import {
  applyDraftAction,
  getDraftActionAvailability,
  getDraftActionPointDelta,
  getDraftHoldUpkeepCost,
  getDraftOperatorCost,
  startDraft,
  type DraftEngineOptions,
} from './draft'

function operator(id: string, rarity: Operator['rarity']): Operator {
  return {
    id,
    name: id,
    rarity,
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

const pool = [
  operator('one', 1),
  operator('two', 2),
  operator('three', 3),
  operator('four', 4),
  operator('five', 5),
  operator('six', 6),
  operator('extra1', 4),
  operator('extra2', 4),
  operator('extra3', 4),
]

const options: DraftEngineOptions = {
  random: () => 0,
  actionRules: {
    forfeit: { enabled: true },
    reroll: { charges: 1 },
    hold: { enabled: true },
  },
  economyRules: { enabled: true, startingPoints: 20 },
}

const zeroRarityCosts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }

describe('Draft point economy', () => {
  it('uses locked rarity baselines and operator overrides', () => {
    expect(pool.slice(0, 6).map((operator) => getDraftOperatorCost(operator, options))).toEqual([
      8, 6, 4, 0, -12, -32,
    ])
    expect(
      getDraftOperatorCost(pool[5], {
        economyRules: { operatorCostOverrides: { six: -25 } },
      }),
    ).toBe(-25)
  })

  it('ceil-rounds the final signed transaction after modifiers and upkeep', () => {
    const roundingOptions: DraftEngineOptions = {
      random: () => 0,
      actionRules: { hold: { enabled: true } },
      economyRules: {
        enabled: true,
        startingPoints: 20,
        rarityCosts: { ...zeroRarityCosts, 4: -5.5, 1: 5.5 },
        holdUpkeep: -0.6,
      },
    }
    const costOnly = getDraftActionPointDelta(
      pool,
      { type: 'pick', operatorId: 'four' },
      roundingOptions,
    )
    const refund = getDraftActionPointDelta(
      pool,
      { type: 'pick', operatorId: 'one' },
      roundingOptions,
    )
    expect(costOnly).toBe(-5)
    expect(refund).toBe(6)
    expect(
      getDraftActionPointDelta(pool, { type: 'pick', operatorId: 'four' }, roundingOptions, {
        heldOperatorId: 'two',
      }),
    ).toBe(-6)
  })

  it('charges negative-cost picks and lets positive refunds generate budget', () => {
    let state = startDraft(pool, 6, options)
    expect(state.points).toBe(20)
    state = applyDraftAction(state, pool, { type: 'pick', operatorId: 'one' }, options)
    expect(state.points).toBe(28)

    const costlyPool = [pool[4], pool[0], pool[1], ...pool.slice(5)]
    state = startDraft(costlyPool, 6, options)
    state = applyDraftAction(state, costlyPool, { type: 'pick', operatorId: 'five' }, options)
    expect(state.points).toBe(8)
  })

  it('reports and enforces an unaffordable offered pick without hiding it', () => {
    const costlyPool = [pool[5], pool[0], pool[1], ...pool.slice(6)]
    const zeroBudget = {
      ...options,
      economyRules: { enabled: true, startingPoints: 0 },
    }
    const state = startDraft(costlyPool, 6, zeroBudget)
    expect(state.currentOfferIds).toContain('six')
    expect(
      getDraftActionPointDelta(costlyPool, { type: 'pick', operatorId: 'six' }, zeroBudget),
    ).toBe(-32)
    expect(
      getDraftActionAvailability(state, { type: 'pick', operatorId: 'six' }, zeroBudget, costlyPool)
        .reason,
    ).toBe('insufficient-points')
    expect(() =>
      applyDraftAction(state, costlyPool, { type: 'pick', operatorId: 'six' }, zeroBudget),
    ).toThrow('insufficient-points')
  })

  it('charges flat upkeep only when carrying a Hold through a Pick or Forfeit', () => {
    const opts = {
      ...options,
      economyRules: {
        ...options.economyRules,
        rarityCosts: zeroRarityCosts,
        holdCost: -3,
        holdUpkeep: -1,
        forfeitRebate: 6,
      },
    }
    let s = startDraft(pool, 6, opts)
    const id = s.currentOfferIds[0]
    s = applyDraftAction(s, pool, { type: 'hold', operatorId: id }, opts)
    expect(s.points).toBe(17)
    expect(getDraftHoldUpkeepCost(s, opts)).toBe(-1)
    for (const [action, delta] of [
      [{ type: 'pick', operatorId: id }, 0],
      [{ type: 'release-hold' }, 0],
      [{ type: 'reroll' }, 0],
      [{ type: 'forfeit' }, 5],
      [{ type: 'pick', operatorId: s.currentOfferIds[0] }, -1],
    ] as const) {
      expect(getDraftActionPointDelta(pool, action, opts, s)).toBe(delta)
      expect(applyDraftAction(s, pool, action, opts).points).toBe(s.points + delta)
    }
  })
  it('keeps Standard Draft point-neutral when economy is disabled', () => {
    let state = startDraft(pool, 4, { random: () => 0 })
    state = applyDraftAction(
      state,
      pool,
      { type: 'pick', operatorId: state.currentOfferIds[0] },
      { random: () => 0 },
    )
    expect(state.economyRulesEnabled).toBe(false)
    expect(state.points).toBe(0)
  })
})
