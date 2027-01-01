import type { DraftPullDistribution, DraftRateUpRule } from './draftDistribution'
import { DRAFT_OFFER_SIZE } from './types'
import type {
  DraftActionRules,
  DraftConfigurationInput,
  DraftEconomyRules,
  DraftEngineOptions,
  ResolvedDraftConfiguration,
} from './types'

export const DEFAULT_DRAFT_MAX_ROUNDS: number | null = null

export const DEFAULT_DRAFT_ACTION_RULES: DraftActionRules = {
  hold: { enabled: false },
  forfeit: { enabled: false },
  reroll: { charges: 0 },
}
export const DEFAULT_DRAFT_ECONOMY_RULES: DraftEconomyRules = {
  enabled: false,
  startingPoints: 0,
  rarityCosts: { 1: 8, 2: 6, 3: 4, 4: 0, 5: -12, 6: -32 },
  operatorCostOverrides: {},
  forfeitRebate: 4,
  holdCost: 0,
  holdUpkeep: 0,
}

const DEFAULT_DRAFT_PULL_DISTRIBUTION: DraftPullDistribution = {
  type: 'equal',
}

function cloneRateUp(rateUp: DraftRateUpRule): DraftRateUpRule {
  return { ...rateUp, featuredOperatorIds: [...rateUp.featuredOperatorIds] }
}

function clonePullDistribution(distribution: DraftPullDistribution): DraftPullDistribution {
  if (distribution.type === 'equal') return { type: 'equal' }
  if (distribution.type === 'arknights') {
    return {
      type: 'arknights',
      firstTenActualFiveStarGuarantee: distribution.firstTenActualFiveStarGuarantee,
      rateUps: distribution.rateUps
        ? Object.fromEntries(
            Object.entries(distribution.rateUps).map(([id, rateUp]) => [id, cloneRateUp(rateUp)]),
          )
        : undefined,
    }
  }
  return {
    type: 'custom',
    buckets: distribution.buckets.map((bucket) => ({
      ...bucket,
      rarities: [...bucket.rarities],
      rateUp: bucket.rateUp ? cloneRateUp(bucket.rateUp) : undefined,
    })),
  }
}

export function resolveDraftConfiguration(
  input: DraftConfigurationInput = {},
): ResolvedDraftConfiguration {
  const actionRules = input.actionRules ?? {}
  const economyRules = input.economyRules ?? {}
  return {
    offerSize: input.offerSize ?? DRAFT_OFFER_SIZE,
    maxRounds: input.maxRounds ?? DEFAULT_DRAFT_MAX_ROUNDS,
    actionRules: {
      hold: { ...DEFAULT_DRAFT_ACTION_RULES.hold, ...actionRules.hold },
      forfeit: {
        ...DEFAULT_DRAFT_ACTION_RULES.forfeit,
        ...actionRules.forfeit,
      },
      reroll: { ...DEFAULT_DRAFT_ACTION_RULES.reroll, ...actionRules.reroll },
    },
    economyRules: {
      ...DEFAULT_DRAFT_ECONOMY_RULES,
      ...economyRules,
      rarityCosts: {
        ...DEFAULT_DRAFT_ECONOMY_RULES.rarityCosts,
        ...economyRules.rarityCosts,
      },
      operatorCostOverrides: {
        ...DEFAULT_DRAFT_ECONOMY_RULES.operatorCostOverrides,
        ...economyRules.operatorCostOverrides,
      },
    },
    pullDistribution: clonePullDistribution(
      input.pullDistribution ?? DEFAULT_DRAFT_PULL_DISTRIBUTION,
    ),
  }
}

export function resolveDraftEngineConfiguration(
  options: DraftEngineOptions = {},
): ResolvedDraftConfiguration {
  const { configuration } = options
  const overrides = options
  return resolveDraftConfiguration({
    ...configuration,
    ...overrides,
    actionRules: { ...configuration?.actionRules, ...overrides.actionRules },
    economyRules: {
      ...configuration?.economyRules,
      ...overrides.economyRules,
      rarityCosts: {
        ...configuration?.economyRules?.rarityCosts,
        ...overrides.economyRules?.rarityCosts,
      },
      operatorCostOverrides: {
        ...configuration?.economyRules?.operatorCostOverrides,
        ...overrides.economyRules?.operatorCostOverrides,
      },
    },
  })
}
export function validateDraftConfiguration(configuration: ResolvedDraftConfiguration): void {
  if (!Number.isInteger(configuration.offerSize) || configuration.offerSize < 1) {
    throw new Error('Draft offer size must be a positive integer.')
  }
  if (
    configuration.maxRounds !== null &&
    (!Number.isInteger(configuration.maxRounds) || configuration.maxRounds < 1)
  ) {
    throw new Error('Draft maximum rounds must be null or a positive integer.')
  }
  const { hold, forfeit, reroll } = configuration.actionRules
  if (
    [hold.enabled, forfeit.enabled, configuration.economyRules.enabled].some(
      (flag) => typeof flag !== 'boolean',
    )
  )
    throw Error('Draft flags must be boolean.')
  if (!Number.isSafeInteger(reroll.charges) || reroll.charges < 0)
    throw Error('Draft reroll charges must be a non-negative integer.')
  const { holdUpkeep, holdCost, forfeitRebate, startingPoints } = configuration.economyRules
  if (
    ![holdUpkeep, holdCost, forfeitRebate, startingPoints].every(Number.isFinite) ||
    holdUpkeep > 0 ||
    holdCost > 0 ||
    forfeitRebate < 0 ||
    startingPoints < 0
  )
    throw Error(
      'Invalid Draft economy. Hold and upkeep must be non-positive and funds and rebates non-negative.',
    )
}
export function draftPullDistributionLabel(distribution: DraftPullDistribution): string {
  switch (distribution.type) {
    case 'equal':
      return 'Equal Opportunity'
    case 'arknights':
      return 'Arknights Headhunting'
    case 'custom':
      return 'Custom Distribution'
  }
}

/** The simplest built-in Rulebook-equivalent configuration: plain pick 1 of 3. */
export const STANDARD_DRAFT_CONFIGURATION: ResolvedDraftConfiguration = resolveDraftConfiguration()
