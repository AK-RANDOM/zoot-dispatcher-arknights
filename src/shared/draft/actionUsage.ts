import type { DraftActionType, DraftActionUsageMap, DraftState } from './types'

export function resetRoundUsage(usage: DraftActionUsageMap): DraftActionUsageMap {
  return Object.fromEntries(
    Object.entries(usage).map(([action, value]) => [action, { ...value, round: 0 }]),
  ) as DraftActionUsageMap
}

export function recordActionUsage(state: DraftState, action: DraftActionType): DraftActionUsageMap {
  const usage = state.actionUsage[action]
  return {
    ...state.actionUsage,
    [action]: {
      total: usage.total + 1,
      round: usage.round + 1,
      lastUsedRound: state.roundNumber,
    },
  }
}

export function advanceDraftRound(state: DraftState, actionUsage = state.actionUsage): DraftState {
  return {
    ...state,
    roundNumber: state.roundNumber + 1,
    completedRounds: state.completedRounds + 1,
    actionUsage: resetRoundUsage(actionUsage),
    currentOfferIds: [],
  }
}
