import { describe, expect, it } from 'vitest'
import { startDraft } from './session'
import { advanceDraftRound, recordActionUsage, resetRoundUsage } from './actionUsage'

describe('Draft action accounting shared by projection and commitment', () => {
  it('records an action against its originating round without mutating the snapshot', () => {
    const state = { ...startDraft([], 3), roundNumber: 7, completedRounds: 4 }
    const before = structuredClone(state)
    const usage = recordActionUsage(state, 'hold')
    expect(usage.hold).toEqual({ total: 1, round: 1, lastUsedRound: 7 })
    expect(state).toEqual(before)
    const next = advanceDraftRound(state, usage)
    expect(next.roundNumber).toBe(8)
    expect(next.completedRounds).toBe(5)
    expect(next.actionUsage.hold).toEqual({ total: 1, round: 0, lastUsedRound: 7 })
    expect(usage.hold.round).toBe(1)
    expect(state).toEqual(before)
  })
  it('resets round limits while retaining lifetime counts and cooldown origins', () => {
    const state = startDraft([], 3)
    const usage = recordActionUsage({ ...state, roundNumber: 3 }, 'reroll')
    const reset = resetRoundUsage(usage)
    expect(reset.reroll).toEqual({ total: 1, round: 0, lastUsedRound: 3 })
    expect(usage.reroll.round).toBe(1)
  })
  it('detaches every round-usage record from the prior snapshot', () => {
    const original = startDraft([], 3).actionUsage
    const reset = resetRoundUsage(original)
    reset.pick.total = 99
    reset.hold.lastUsedRound = 99
    expect(original.pick.total).toBe(0)
    expect(original.hold.lastUsedRound).toBeNull()
  })
})
