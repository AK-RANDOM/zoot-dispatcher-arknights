import type { Operator } from '../operators/operator'
import { remainingDraftSlots } from './capacity'
import { resolveDraftEngineConfiguration } from './config'
import { getDraftActionPointDeltaWithConfiguration } from './economy'
import type {
  DraftAction,
  DraftActionAvailability,
  DraftActionPreflight,
  DraftEngineOptions,
  DraftState,
  ResolvedDraftConfiguration,
} from './types'

export function evaluateDraftActionWithConfiguration(
  state: DraftState,
  pool: readonly Operator[],
  action: DraftAction,
  configuration: ResolvedDraftConfiguration,
): DraftActionAvailability {
  if (state.status !== 'active') {
    return { available: false, reason: 'draft-complete' }
  }

  const selectingCurrent =
    (action.type === 'pick' || action.type === 'hold') &&
    state.currentOfferIds.includes(action.operatorId)
  const selectingHeld = action.type === 'pick' && state.heldOperatorId === action.operatorId
  if ((action.type === 'pick' || action.type === 'hold') && !selectingCurrent && !selectingHeld) {
    return { available: false, reason: 'invalid-offer-selection' }
  }
  if (action.type === 'hold' && state.heldOperatorId !== null) {
    return { available: false, reason: 'hold-slot-occupied' }
  }
  if (action.type === 'release-hold' && state.heldOperatorId === null) {
    return { available: false, reason: 'hold-slot-empty' }
  }

  if ((action.type === 'pick' || action.type === 'forfeit') && remainingDraftSlots(state) === 0) {
    return {
      available: false,
      reason: action.type === 'pick' ? 'capacity-full' : 'capacity-forfeit-unavailable',
    }
  }
  if (state.economyRulesEnabled) {
    const delta = getDraftActionPointDeltaWithConfiguration(pool, action, configuration, state)
    if (delta < 0 && state.points + delta < 0) {
      return { available: false, reason: 'insufficient-points' }
    }
  }

  const rules = configuration.actionRules
  switch (action.type) {
    case 'hold':
    case 'forfeit':
      if (!rules[action.type].enabled) return { available: false, reason: 'action-disabled' }
      break
    case 'reroll':
      if (!rules.reroll.charges) return { available: false, reason: 'action-disabled' }
      if (state.rerollsRemaining === 0) return { available: false, reason: 'per-draft-limit' }
      break
    case 'release-hold':
    case 'pick':
      break
    default:
      return { available: false, reason: 'action-disabled' }
  }
  return { available: true, reason: null }
}
export function evaluateDraftAction(
  state: DraftState,
  pool: readonly Operator[],
  action: DraftAction,
  options: DraftEngineOptions = {},
): DraftActionAvailability {
  return evaluateDraftActionWithConfiguration(
    state,
    pool,
    action,
    resolveDraftEngineConfiguration(options),
  )
}

export function getDraftActionAvailability(
  state: DraftState,
  action: DraftAction,
  options: DraftEngineOptions = {},
  pool?: readonly Operator[],
): DraftActionAvailability {
  const configuration = resolveDraftEngineConfiguration(options)
  if (state.economyRulesEnabled && action.type === 'pick' && !pool) {
    throw new Error(
      'Draft action availability requires the eligible pool for economy-enabled picks.',
    )
  }
  return evaluateDraftActionWithConfiguration(state, pool ?? [], action, configuration)
}

function hasAvailableCandidateAction(
  state: DraftState,
  pool: readonly Operator[],
  configuration: ResolvedDraftConfiguration,
  type: 'pick' | 'hold',
): boolean {
  const candidateIds =
    type === 'pick' && state.heldOperatorId
      ? [...state.currentOfferIds, state.heldOperatorId]
      : state.currentOfferIds
  return candidateIds.some(
    (operatorId) =>
      evaluateDraftActionWithConfiguration(state, pool, { type, operatorId }, configuration)
        .available,
  )
}

export function hasDraftValidContinuationWithConfiguration(
  state: DraftState,
  pool: readonly Operator[],
  configuration: ResolvedDraftConfiguration,
): boolean {
  if (state.status !== 'active') return false
  if (hasAvailableCandidateAction(state, pool, configuration, 'pick')) return true
  if (
    evaluateDraftActionWithConfiguration(state, pool, { type: 'forfeit' }, configuration).available
  )
    return true
  if (remainingDraftSlots(state) === 0) return false
  if (hasAvailableCandidateAction(state, pool, configuration, 'hold')) return true
  if (
    evaluateDraftActionWithConfiguration(state, pool, { type: 'reroll' }, configuration).available
  )
    return true
  if (
    evaluateDraftActionWithConfiguration(state, pool, { type: 'release-hold' }, configuration)
      .available
  )
    return true
  return false
}

export function hasDraftValidContinuation(
  state: DraftState,
  pool: readonly Operator[],
  options: DraftEngineOptions = {},
): boolean {
  return hasDraftValidContinuationWithConfiguration(
    state,
    pool,
    resolveDraftEngineConfiguration(options),
  )
}

function isGuaranteedNoValidMoveAfterAction(
  state: DraftState,
  pool: readonly Operator[],
  action: DraftAction,
  configuration: ResolvedDraftConfiguration,
): boolean {
  // Only a release leaves the existing offer in place. Other moves end
  // the draft or draw an unseen offer, so preflight must not consume RNG.
  return (
    action.type === 'release-hold' &&
    !hasDraftValidContinuationWithConfiguration(
      { ...state, heldOperatorId: null },
      pool,
      configuration,
    )
  )
}
export function evaluateDraftActionPreflightWithConfiguration(
  state: DraftState,
  pool: readonly Operator[],
  action: DraftAction,
  configuration: ResolvedDraftConfiguration,
): DraftActionPreflight {
  const availability = evaluateDraftActionWithConfiguration(state, pool, action, configuration)
  if (!availability.available) {
    return {
      ...availability,
      terminalAfterAction: false,
      terminalReason: null,
    }
  }
  const terminalAfterAction = isGuaranteedNoValidMoveAfterAction(state, pool, action, configuration)
  return {
    ...availability,
    terminalAfterAction,
    terminalReason: terminalAfterAction ? 'no-valid-move' : null,
  }
}

export function evaluateDraftActionPreflight(
  state: DraftState,
  pool: readonly Operator[],
  action: DraftAction,
  options: DraftEngineOptions = {},
): DraftActionPreflight {
  return evaluateDraftActionPreflightWithConfiguration(
    state,
    pool,
    action,
    resolveDraftEngineConfiguration(options),
  )
}
