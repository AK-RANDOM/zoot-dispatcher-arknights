import {
  currentDraftOwnershipCapacity,
  evaluateDraftAction,
  getDraftActionPointDelta,
  getDraftHoldUpkeepCostWithConfiguration,
  getDraftOperatorCostWithConfiguration,
  type DraftAction,
  type DraftActionBlockReason,
  type DraftState,
  type ResolvedDraftConfiguration,
} from '../../../../../shared/draft/draft'
import type { Operator } from '../../../../../shared/operators/operator'

// Display reference only. A pick always uses its resolved operator cost.
export const sixStarStartingPrice = -14

export type DraftEconomyTone = 'rebate' | 'neutral' | 'cost'

export interface DraftEconomyValuePresentation {
  /** Signed domain value. Negative is a cost, positive is a rebate to the player. */
  pointDelta: number
  /** Absolute display value used by the compact Draft UI. */
  amount: number
  tone: DraftEconomyTone
}

export interface DraftActionPresentation {
  action: DraftAction
  available: boolean
  blockReason: DraftActionBlockReason | null
  blockReasonLabel: string | null
  economy: DraftEconomyValuePresentation
}

export interface DraftOperatorPresentation {
  operatorId: string
  resolvedCost: number | null
  price: DraftEconomyValuePresentation | null
  pick: DraftActionPresentation
  hold: DraftActionPresentation | null
}

export interface DraftHoldPresentation {
  operatorId: string
  currentUpkeep: DraftEconomyValuePresentation
}

export interface DraftStatusPresentation {
  roundNumber: number | null
  selectedCount: number
  targetSize: number
  points: number | null
}

export type DraftSquadSlotState = 'valid' | 'invalid'

export interface DraftSquadSlotPresentation {
  slotNumber: number
  state: DraftSquadSlotState
  operatorId: string | null
}

export const DRAFT_STANDARD_SLOT_COUNT = 12

const actionReasonLabels: Record<DraftActionBlockReason, string> = {
  'draft-complete': 'Draft is complete.',
  'action-disabled': 'This action is disabled by this Draft preset.',
  'invalid-offer-selection': 'This operator is not available for that action.',
  'hold-slot-occupied': 'The Hold slot is already occupied.',
  'hold-slot-empty': 'The Hold slot is empty.',
  'per-draft-limit': 'No rerolls left.',
  'capacity-full': 'No open squad slots.',
  'capacity-forfeit-unavailable': 'No open permanent slot to forfeit.',
  'insufficient-points': 'Not enough points.',
}

export function draftPointDeltaLabel(delta: number): string {
  if (delta === 0) return 'Free'
  const amount = Math.abs(delta)
  return `${delta > 0 ? 'Gain' : 'Spend'} ${amount} ${amount === 1 ? 'point' : 'points'}`
}

export function draftEconomyValue(pointDelta: number): DraftEconomyValuePresentation {
  return {
    pointDelta,
    amount: Math.abs(pointDelta),
    tone: pointDelta > 0 ? 'rebate' : pointDelta < 0 ? 'cost' : 'neutral',
  }
}

export function resolveDraftActionPresentation(
  state: DraftState,
  pool: readonly Operator[],
  action: DraftAction,
  configuration: ResolvedDraftConfiguration,
): DraftActionPresentation {
  const availability = evaluateDraftAction(state, pool, action, {
    configuration,
  })
  const pointDelta = getDraftActionPointDelta(pool, action, { configuration }, state)

  return {
    action,
    available: availability.available,
    blockReason: availability.reason,
    blockReasonLabel: availability.reason ? actionReasonLabels[availability.reason] : null,
    economy: draftEconomyValue(pointDelta),
  }
}

export function draftRerollLabel(state: DraftState) {
  return state.rerollsRemaining > 0
    ? { title: 'Reroll', detail: state.rerollsRemaining + ' left this draft' }
    : { title: 'No rerolls left', detail: '' }
}
export function resolveDraftOperatorPresentation(
  state: DraftState,
  pool: readonly Operator[],
  operator: Operator,
  configuration: ResolvedDraftConfiguration,
): DraftOperatorPresentation {
  const resolvedCost = state.economyRulesEnabled
    ? getDraftOperatorCostWithConfiguration(operator, configuration)
    : null
  const pick = resolveDraftActionPresentation(
    state,
    pool,
    { type: 'pick', operatorId: operator.id },
    configuration,
  )
  const hold = configuration.actionRules.hold.enabled
    ? resolveDraftActionPresentation(
        state,
        pool,
        { type: 'hold', operatorId: operator.id },
        configuration,
      )
    : null

  const displayedCost = state.economyRulesEnabled ? pick.economy.pointDelta : null
  return {
    operatorId: operator.id,
    resolvedCost,
    price: displayedCost === null ? null : draftEconomyValue(displayedCost),
    pick,
    hold,
  }
}

export function resolveDraftHoldPresentation(
  state: DraftState,
  configuration: ResolvedDraftConfiguration,
): DraftHoldPresentation | null {
  if (!state.heldOperatorId) return null
  const upkeepCost = getDraftHoldUpkeepCostWithConfiguration(state, configuration)
  return {
    operatorId: state.heldOperatorId,
    currentUpkeep: draftEconomyValue(upkeepCost),
  }
}

export function resolveDraftSquadPresentation(state: DraftState) {
  const count = currentDraftOwnershipCapacity(state)
  return {
    slots: Array.from(
      { length: DRAFT_STANDARD_SLOT_COUNT },
      (_, index): DraftSquadSlotPresentation => ({
        slotNumber: index + 1,
        state: index < count ? 'valid' : 'invalid',
        operatorId: state.draftedOperatorIds[index] ?? null,
      }),
    ),
  }
}
export function resolveDraftStatusPresentation(
  state: DraftState | null,
  targetSize: number,
): DraftStatusPresentation {
  return {
    roundNumber: state?.roundNumber ?? null,
    selectedCount: state?.draftedOperatorIds.length ?? 0,
    targetSize: state ? currentDraftOwnershipCapacity(state) : targetSize,
    points: state?.economyRulesEnabled ? state.points : null,
  }
}
