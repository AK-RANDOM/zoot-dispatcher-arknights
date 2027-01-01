import type { Operator } from '../operators/operator'
import {
  evaluateDraftActionWithConfiguration,
  hasDraftValidContinuationWithConfiguration,
} from './actions'
import { remainingDraftSlots } from './capacity'
import { resolveDraftEngineConfiguration, validateDraftConfiguration } from './config'
import { getDraftActionPointDeltaWithConfiguration } from './economy'
import { generateDraftOffer } from './offers'
import { assertDraftPoolIdentity, createDraftPoolKey } from './pool'
import type {
  DraftAction,
  DraftCompletionReason,
  DraftEngineOptions,
  DraftHistoryEvent,
  DraftState,
  ResolvedDraftConfiguration,
} from './types'

function historyOperatorId(state: DraftState, action: DraftAction): string | null {
  switch (action.type) {
    case 'pick':
    case 'hold':
      return action.operatorId
    case 'release-hold':
      return state.heldOperatorId
    default:
      return null
  }
}

function recordHistoryAction(state: DraftState, action: DraftAction): DraftHistoryEvent[] {
  return [
    ...state.history,
    {
      type: 'action',
      roundNumber: state.roundNumber,
      action: action.type,
      operatorId: historyOperatorId(state, action),
    },
  ]
}

function recordHistoryOffer(
  history: readonly DraftHistoryEvent[],
  roundNumber: number,
  operatorIds: readonly string[],
  source: Extract<DraftHistoryEvent, { type: 'offer' }>['source'],
): DraftHistoryEvent[] {
  return [...history, { type: 'offer', roundNumber, operatorIds: [...operatorIds], source }]
}

function completeState(state: DraftState, reason: DraftCompletionReason): DraftState {
  return {
    ...state,
    currentOfferIds: [],
    status: 'complete',
    completionReason: reason,
  }
}

function completeIfNoValidMove(
  state: DraftState,
  pool: readonly Operator[],
  configuration: ResolvedDraftConfiguration,
): DraftState {
  if (state.status !== 'active') return state
  return hasDraftValidContinuationWithConfiguration(state, pool, configuration)
    ? state
    : completeState(state, 'no-valid-move')
}

function unpicked(state: DraftState, kept?: string) {
  return [...state.discardPileOperatorIds, ...state.currentOfferIds.filter((id) => id !== kept)]
}

function beginNextRound(
  state: DraftState,
  pool: readonly Operator[],
  options: DraftEngineOptions,
  configuration: ResolvedDraftConfiguration,
): DraftState {
  if (state.draftedOperatorIds.length >= state.targetSize) {
    return completeState(
      { ...state, completedRounds: state.completedRounds + 1 },
      'squad-size-reached',
    )
  }

  if (configuration.maxRounds !== null && state.roundNumber >= configuration.maxRounds) {
    return completeState(
      { ...state, completedRounds: state.completedRounds + 1 },
      'round-limit-reached',
    )
  }

  if (remainingDraftSlots(state) === 0) {
    return completeState(
      { ...state, completedRounds: state.completedRounds + 1 },
      'capacity-exhausted',
    )
  }

  const nextBase = {
    ...state,
    roundNumber: state.roundNumber + 1,
    completedRounds: state.completedRounds + 1,
    currentOfferIds: [],
  }
  const offer = generateDraftOffer(pool, nextBase, options, configuration)
  if (!offer) {
    return completeState({ ...nextBase, roundNumber: state.roundNumber }, 'pool-exhausted')
  }
  return completeIfNoValidMove(
    {
      ...nextBase,
      currentOfferIds: offer.ids,
      discardPileOperatorIds: offer.discardPileOperatorIds,
      history: recordHistoryOffer(nextBase.history, nextBase.roundNumber, offer.ids, 'round-start'),
      pullsSinceSixStar: offer.pullsSinceSixStar,
      generatedCandidateCount: offer.generatedCandidateCount,
      actualFiveStarGeneratedInFirstTen: offer.actualFiveStarGeneratedInFirstTen,
      status: 'active',
      completionReason: null,
    },
    pool,
    configuration,
  )
}

export function startDraft(
  pool: readonly Operator[],
  targetSize: number,
  options: DraftEngineOptions = {},
): DraftState {
  const configuration = resolveDraftEngineConfiguration(options)
  validateDraftConfiguration(configuration)

  const economy = configuration.economyRules
  const base: DraftState = {
    targetSize,
    offerSize: configuration.offerSize,
    poolKey: createDraftPoolKey(pool, targetSize),
    draftedOperatorIds: [],
    currentOfferIds: [],
    discardedOperatorIds: [],
    discardPileOperatorIds: [],
    heldOperatorId: null,
    roundNumber: 1,
    completedRounds: 0,
    forfeitedCapacityCount: 0,
    points: economy.enabled ? economy.startingPoints : 0,
    economyRulesEnabled: economy.enabled,
    pullsSinceSixStar: 0,
    generatedCandidateCount: 0,
    actualFiveStarGeneratedInFirstTen: false,
    rerollsRemaining: configuration.actionRules.reroll.charges,
    history: [],
    status: 'active',
    completionReason: null,
  }

  const offer = generateDraftOffer(pool, base, options, configuration)
  return offer
    ? completeIfNoValidMove(
        {
          ...base,
          currentOfferIds: offer.ids,
          discardPileOperatorIds: offer.discardPileOperatorIds,
          history: recordHistoryOffer(base.history, base.roundNumber, offer.ids, 'initial'),
          pullsSinceSixStar: offer.pullsSinceSixStar,
          generatedCandidateCount: offer.generatedCandidateCount,
          actualFiveStarGeneratedInFirstTen: offer.actualFiveStarGeneratedInFirstTen,
        },
        pool,
        configuration,
      )
    : completeState(base, 'pool-exhausted')
}

export function applyDraftAction(
  state: DraftState,
  pool: readonly Operator[],
  action: DraftAction,
  options: DraftEngineOptions = {},
): DraftState {
  assertDraftPoolIdentity(state, pool)
  const configuration = resolveDraftEngineConfiguration(options)
  validateDraftConfiguration(configuration)

  const availability = evaluateDraftActionWithConfiguration(state, pool, action, configuration)
  if (!availability.available) {
    throw new Error(`Draft action ${action.type} is unavailable: ${availability.reason}.`)
  }

  const history = recordHistoryAction(state, action)
  const points =
    state.points + getDraftActionPointDeltaWithConfiguration(pool, action, configuration, state)
  switch (action.type) {
    case 'pick': {
      if (state.draftedOperatorIds.includes(action.operatorId)) {
        throw new Error(`Operator ${action.operatorId} has already been drafted.`)
      }
      const fromHold = state.heldOperatorId === action.operatorId
      return beginNextRound(
        {
          ...state,
          discardPileOperatorIds: unpicked(state, action.operatorId),
          draftedOperatorIds: [...state.draftedOperatorIds, action.operatorId],
          heldOperatorId: fromHold ? null : state.heldOperatorId,
          points,
          history,
        },
        pool,
        options,
        configuration,
      )
    }
    case 'hold': {
      return beginNextRound(
        {
          ...state,
          discardPileOperatorIds: unpicked(state, action.operatorId),
          heldOperatorId: action.operatorId,
          points,
          history,
        },
        pool,
        options,
        configuration,
      )
    }
    case 'release-hold':
      return completeIfNoValidMove(
        {
          ...state,
          heldOperatorId: null,
          points,
          history,
        },
        pool,
        configuration,
      )
    case 'forfeit': {
      return beginNextRound(
        {
          ...state,
          discardPileOperatorIds: unpicked(state),
          forfeitedCapacityCount: state.forfeitedCapacityCount + 1,
          points,
          history,
        },
        pool,
        options,
        configuration,
      )
    }
    case 'reroll': {
      const next: DraftState = {
        ...state,
        discardedOperatorIds: [...state.discardedOperatorIds, ...state.currentOfferIds],
        rerollsRemaining: state.rerollsRemaining - 1,
        points,
        history,
        currentOfferIds: [],
      }
      const offer = generateDraftOffer(pool, next, options, configuration)
      return offer
        ? completeIfNoValidMove(
            {
              ...next,
              currentOfferIds: offer.ids,
              discardPileOperatorIds: offer.discardPileOperatorIds,
              history: recordHistoryOffer(next.history, next.roundNumber, offer.ids, 'reroll'),
              pullsSinceSixStar: offer.pullsSinceSixStar,
              generatedCandidateCount: offer.generatedCandidateCount,
              actualFiveStarGeneratedInFirstTen: offer.actualFiveStarGeneratedInFirstTen,
            },
            pool,
            configuration,
          )
        : completeState(next, 'pool-exhausted')
    }
  }
}

export function pickDraftOperator(
  state: DraftState,
  pool: readonly Operator[],
  operatorId: string,
  options: DraftEngineOptions = {},
): DraftState {
  return applyDraftAction(state, pool, { type: 'pick', operatorId }, options)
}
