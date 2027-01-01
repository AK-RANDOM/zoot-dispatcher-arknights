import type { Operator } from '../operators/operator'
import type { DraftPullDistribution } from './draftDistribution'

export const DRAFT_OFFER_SIZE = 3 as const

export type DraftRandomSource = () => number
export type DraftCandidateGenerator = (
  candidates: readonly Operator[],
  count: number,
  random: DraftRandomSource,
) => readonly Operator[]

export type DraftStatus = 'active' | 'complete'
export type DraftCompletionReason =
  | 'squad-size-reached'
  | 'pool-exhausted'
  | 'capacity-exhausted'
  | 'round-limit-reached'
  | 'no-valid-move'
  | 'finalized'
export type DraftActionType = 'pick' | 'forfeit' | 'hold' | 'release-hold' | 'reroll'
export type DraftHistoryEvent =
  | {
      type: 'offer'
      roundNumber: number
      operatorIds: string[]
      source: 'initial' | 'round-start' | 'reroll'
    }
  | {
      type: 'action'
      roundNumber: number
      action: DraftActionType
      operatorId: string | null
    }

export type DraftActionBlockReason =
  | 'draft-complete'
  | 'action-disabled'
  | 'invalid-offer-selection'
  | 'hold-slot-occupied'
  | 'hold-slot-empty'
  | 'per-draft-limit'
  | 'capacity-full'
  | 'capacity-forfeit-unavailable'
  | 'insufficient-points'

export interface DraftActionRules {
  hold: { enabled: boolean }
  forfeit: { enabled: boolean }
  reroll: { charges: number }
}
export interface DraftEconomyRules {
  enabled: boolean
  startingPoints: number
  rarityCosts: Record<number, number>
  operatorCostOverrides: Record<string, number>
  forfeitRebate: number
  holdCost: number
  holdUpkeep: number
}

export type PartialDraftActionRules = Partial<DraftActionRules>

export interface DraftConfigurationInput {
  offerSize?: number
  maxRounds?: number | null
  actionRules?: PartialDraftActionRules
  economyRules?: Partial<DraftEconomyRules>
  pullDistribution?: DraftPullDistribution
}

export interface ResolvedDraftConfiguration {
  offerSize: number
  maxRounds: number | null
  actionRules: DraftActionRules
  economyRules: DraftEconomyRules
  pullDistribution: DraftPullDistribution
}

export interface DraftEngineOptions extends DraftConfigurationInput {
  configuration?: DraftConfigurationInput
  candidateGenerator?: DraftCandidateGenerator
  random?: DraftRandomSource
}

export interface DraftState {
  targetSize: number
  offerSize: number
  poolKey: string
  draftedOperatorIds: string[]
  currentOfferIds: string[]
  /** Rerolled offers stay out of the pool for the remainder of this run. */
  discardedOperatorIds: string[]
  discardPileOperatorIds: string[]
  heldOperatorId: string | null
  roundNumber: number
  completedRounds: number
  forfeitedCapacityCount: number
  points: number
  economyRulesEnabled: boolean
  pullsSinceSixStar: number
  generatedCandidateCount: number
  actualFiveStarGeneratedInFirstTen: boolean
  rerollsRemaining: number
  history: DraftHistoryEvent[]
  status: DraftStatus
  completionReason: DraftCompletionReason | null
}

export type DraftAction =
  | { type: 'pick'; operatorId: string }
  | { type: 'hold'; operatorId: string }
  | { type: 'release-hold' }
  | { type: 'forfeit' }
  | { type: 'reroll' }

export interface DraftActionAvailability {
  available: boolean
  reason: DraftActionBlockReason | null
}

export interface DraftActionPreflight extends DraftActionAvailability {
  terminalAfterAction: boolean
  terminalReason: Extract<DraftCompletionReason, 'no-valid-move'> | null
}
