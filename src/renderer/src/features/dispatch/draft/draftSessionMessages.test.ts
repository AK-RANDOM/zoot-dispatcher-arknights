import { describe, expect, it } from 'vitest'
import type { DraftState } from '../../../../../shared/draft/draft'
import { draftCompletionMessage } from './draftSessionMessages'

function state(completionReason: DraftState['completionReason']): DraftState {
  return {
    targetSize: 12,
    offerSize: 3,
    poolKey: 'pool',
    draftedOperatorIds: ['one', 'two'],
    currentOfferIds: [],
    discardedOperatorIds: [],
    heldOperatorId: null,
    roundNumber: 3,
    completedRounds: 2,
    forfeitedCapacityCount: 0,
    points: 0,
    economyRulesEnabled: false,
    pullsSinceSixStar: 0,
    generatedCandidateCount: 0,
    actualFiveStarGeneratedInFirstTen: false,
    history: [],
    rerollsRemaining: 0,
    discardPileOperatorIds: [],
    status: 'complete',
    completionReason,
  }
}

describe('draftCompletionMessage', () => {
  it('distinguishes every engine completion reason', () => {
    expect(draftCompletionMessage(state('squad-size-reached'))).toBe(
      'Draft complete. 2 operators drafted.',
    )
    expect(draftCompletionMessage(state('pool-exhausted'))).toBe(
      'Draft ended because fewer than 3 eligible undrafted operators remain. 2 operators drafted.',
    )
    expect(draftCompletionMessage(state('capacity-exhausted'))).toBe(
      'Draft ended. No open squad slots. 2 operators drafted.',
    )
    expect(draftCompletionMessage(state('round-limit-reached'))).toBe(
      'Draft ended at the configured round limit. 2 operators drafted.',
    )
    expect(draftCompletionMessage(state('no-valid-move'))).toBe(
      'Draft ended — no valid moves remain. 2 operators drafted.',
    )
  })
})
