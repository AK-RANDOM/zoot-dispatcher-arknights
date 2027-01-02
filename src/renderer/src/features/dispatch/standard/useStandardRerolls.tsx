import { useMemo } from 'react'

import { checkStandardRerolls } from './standardRerollChecks'
import { useStandardSquadCheck, type StandardSquadRequest } from './useStandardSquadWorker'

import { applySquadConfiguration } from '../../../../../shared/squad/presets'

type Dependencies = {
  chain: import('./StandardSupport').ChainSession | null
  chainValidation:
    | {
        request: import('./useStandardSquadWorker').StandardSquadRequest
        result?:
          import('../../../../../shared/squad/randomizer').ConstraintValidationResult | undefined
        error?: string | undefined
      }
    | undefined
  chainValidationRequest: import('./useStandardSquadWorker').StandardSquadRequest | null
  constraints: import('../../../../../shared/squad/constraints').RandomizerConstraints
  currentSquadConfiguration: import('../../../../../shared/squad/constraints').SquadConfiguration
  dataset: import('../../../../../shared/operators/operator').OperatorDataset | null
  finalOperatorPool: import('../../../../../shared/operators/operator').Operator[]
  keptSlots: number[]
  runWorker: ReturnType<typeof import('./useStandardSquadWorker').useStandardSquadWorker>
  squad: import('../../../../../shared/operators/operator').Operator[]
}
export default function useStandardRerolls({
  chain,
  chainValidation,
  chainValidationRequest,
  constraints,
  currentSquadConfiguration,
  dataset,
  finalOperatorPool,
  keptSlots,
  runWorker,
  squad,
}: Dependencies) {
  const rerollInput = useMemo(() => {
    const current = chain
      ? applySquadConfiguration(chain.constraints, currentSquadConfiguration)
      : constraints
    if (!dataset || squad.length !== current.squadSize) return null
    return {
      current,
      squad,
      pool: chain?.pool ?? finalOperatorPool,
      exhausted: chain?.exhausted ?? [],
      keptSlots,
      chainMode: Boolean(chain),
    }
  }, [chain, constraints, currentSquadConfiguration, dataset, finalOperatorPool, keptSlots, squad])
  const rerollRequest = useMemo<StandardSquadRequest | null>(
    () => (rerollInput?.chainMode ? { type: 'check', input: rerollInput } : null),
    [rerollInput],
  )
  const chainRerolls = useStandardSquadCheck<ReturnType<typeof checkStandardRerolls>>(
    rerollRequest,
    runWorker,
  )
  const rerolls = useMemo(
    () =>
      rerollRequest ? chainRerolls?.result : rerollInput ? checkStandardRerolls(rerollInput) : null,
    [rerollRequest, chainRerolls, rerollInput],
  )
  const checkingRerolls = Boolean(rerollRequest && !chainRerolls)
  const checkingInitial = Boolean(chainValidationRequest && !chainValidation)
  const useBatchReroll = Boolean(chain) || keptSlots.length > 0
  const keepableSlots = squad.flatMap((_, index) =>
    index < constraints.squadSize && !constraints.slots[index]?.operatorId ? [index] : [],
  )
  const allKept =
    keepableSlots.length > 0 && keepableSlots.every((index) => keptSlots.includes(index))
  const rerollableCount = keepableSlots.filter((index) => !keptSlots.includes(index)).length
  const batchRerollLabel =
    rerollableCount === squad.length
      ? 'Reroll All'
      : `Reroll ${rerollableCount} ${rerollableCount === 1 ? 'Slot' : 'Slots'}`
  return {
    allKept,
    batchRerollLabel,
    chainRerolls,
    checkingInitial,
    checkingRerolls,
    keepableSlots,
    rerollInput,
    rerolls,
    useBatchReroll,
  }
}
