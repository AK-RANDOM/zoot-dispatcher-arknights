import type { Operator } from '../operators/operator'
import { resolveDraftEngineConfiguration } from './config'
import { draftOperatorById } from './pool'
import type {
  DraftAction,
  DraftEngineOptions,
  DraftState,
  ResolvedDraftConfiguration,
} from './types'

type DraftActionEconomyState = Pick<DraftState, 'heldOperatorId'>
export function getDraftOperatorCost(
  operator: Operator,
  options: Pick<DraftEngineOptions, 'configuration' | 'economyRules'> = {},
): number {
  const economy = resolveDraftEngineConfiguration(options).economyRules
  return economy.operatorCostOverrides[operator.id] ?? economy.rarityCosts[operator.rarity] ?? 0
}

export function getDraftOperatorCostWithConfiguration(
  operator: Operator,
  configuration: ResolvedDraftConfiguration,
): number {
  const economy = configuration.economyRules
  return economy.operatorCostOverrides[operator.id] ?? economy.rarityCosts[operator.rarity] ?? 0
}

export function draftActionCarriesHoldForward(
  state: DraftActionEconomyState,
  action: DraftAction,
): boolean {
  return (
    !!state.heldOperatorId &&
    (action.type === 'forfeit' ||
      (action.type === 'pick' && action.operatorId !== state.heldOperatorId))
  )
}
export function getDraftHoldUpkeepCostWithConfiguration(
  state: DraftActionEconomyState,
  configuration: ResolvedDraftConfiguration,
) {
  return state.heldOperatorId && configuration.economyRules.enabled
    ? configuration.economyRules.holdUpkeep
    : 0
}
export function getDraftHoldUpkeepCost(
  state: DraftActionEconomyState,
  options: DraftEngineOptions = {},
) {
  return getDraftHoldUpkeepCostWithConfiguration(state, resolveDraftEngineConfiguration(options))
}
export function getDraftActionPointDeltaWithConfiguration(
  pool: readonly Operator[],
  action: DraftAction,
  configuration: ResolvedDraftConfiguration,
  state?: DraftActionEconomyState,
): number {
  const economy = configuration.economyRules
  if (!economy.enabled) return 0

  let delta: number
  switch (action.type) {
    case 'pick': {
      const operator = draftOperatorById(pool, action.operatorId)
      delta = getDraftOperatorCostWithConfiguration(operator, configuration)
      break
    }
    case 'forfeit':
      delta = economy.forfeitRebate
      break
    case 'reroll':
      delta = 0
      break
    case 'hold':
      delta = economy.holdCost
      break
    case 'release-hold':
      delta = 0
      break
  }

  if (state && draftActionCarriesHoldForward(state, action)) {
    delta += getDraftHoldUpkeepCostWithConfiguration(state, configuration)
  }
  return Math.ceil(delta)
}

export function getDraftActionPointDelta(
  pool: readonly Operator[],
  action: DraftAction,
  options: Pick<DraftEngineOptions, 'configuration' | 'economyRules'> = {},
  state?: DraftActionEconomyState,
): number {
  return getDraftActionPointDeltaWithConfiguration(
    pool,
    action,
    resolveDraftEngineConfiguration(options),
    state,
  )
}
