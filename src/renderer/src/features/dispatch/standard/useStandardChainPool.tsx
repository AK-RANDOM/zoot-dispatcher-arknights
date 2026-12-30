import { useMemo } from 'react'

import {
  comparePoolGroups,
  comparePoolOperators,
  groupLabel,
} from '../../../components/pool/PoolPanelPresentation'

import { type Operator } from '../../../../../shared/operators/operator'
import { filterEligibleOperators } from '../../../../../shared/squad/randomizer'

const emptyPool: Operator[] = []

type Dependencies = {
  chain: import('./StandardSupport').ChainSession | null
  chainMode: boolean
  chainPoolGroup: string
  chainPoolSort: string
  chainPoolView: 'available' | 'exhausted'
  constraints: import('../../../../../shared/squad/constraints').RandomizerConstraints
  dataset: import('../../../../../shared/operators/operator').OperatorDataset | null
  finalOperatorPool: import('../../../../../shared/operators/operator').Operator[]
  importedAccount:
    | import('../../../../../shared/account/arknightsAccount').ImportedArknightsAccount
    | null
    | undefined
  showChainHistory: boolean
  squad: import('../../../../../shared/operators/operator').Operator[]
}
export default function useStandardChainPool({
  chain,
  chainMode,
  chainPoolGroup,
  chainPoolSort,
  chainPoolView,
  constraints,
  dataset,
  finalOperatorPool,
  importedAccount,
  showChainHistory,
  squad,
}: Dependencies) {
  const chainInitialPool = useMemo(
    () =>
      chainMode && !chain ? filterEligibleOperators(finalOperatorPool, constraints) : emptyPool,
    [chainMode, chain, finalOperatorPool, constraints],
  )
  const availableChainOperators = useMemo(() => {
    if (!chain) return chainInitialPool
    const used = new Set([...squad, ...chain.exhausted].map(({ id }) => id))
    return chain.pool.filter(({ id }) => !used.has(id))
  }, [chain, chainInitialPool, squad])
  const chainPoolSize = chain?.pool.length ?? chainInitialPool.length
  const showingExhausted = chainPoolView === 'exhausted'
  const displayedChainOperators = showingExhausted
    ? (chain?.exhausted ?? emptyPool)
    : availableChainOperators
  const chainOperatorGroups = useMemo(() => {
    if (!dataset || !showChainHistory) return []
    const poolConstraints = chain?.constraints ?? constraints
    const groups = new Map<string, Operator[]>()
    for (const operator of displayedChainOperators) {
      const label = groupLabel(operator, chainPoolGroup, dataset, poolConstraints, importedAccount)
      const members = groups.get(label)
      if (members) members.push(operator)
      else groups.set(label, [operator])
    }
    const entries = [...groups]
    for (const [, members] of entries) {
      members.sort((left, right) =>
        comparePoolOperators(left, right, chainPoolSort, poolConstraints),
      )
    }
    const direction = chainPoolGroup === 'rarity' ? 'desc' : 'asc'
    return entries.sort((left, right) =>
      comparePoolGroups(left, right, chainPoolGroup, poolConstraints, direction),
    )
  }, [
    dataset,
    showChainHistory,
    chain,
    constraints,
    displayedChainOperators,
    chainPoolGroup,
    chainPoolSort,
    importedAccount,
  ])
  return {
    availableChainOperators,
    chainInitialPool,
    chainOperatorGroups,
    chainPoolSize,
    showingExhausted,
  }
}
