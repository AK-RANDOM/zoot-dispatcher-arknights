import type {
  DraftEconomyRules,
  PartialDraftActionRules,
  ResolvedDraftConfiguration,
} from '../draft/draft'
import type { DraftPullDistribution } from '../draft/draftDistribution'
import type { OperatorClass, OperatorRarity } from '../operators/operator'

export const DRAFT_RULEBOOK_SCHEMA_VERSION = 5 as const

export interface DraftRulebookIdentifier {
  id: string
  name: string
  description: string
  createdAt: string
  revision: string
}

export type DraftRulebookSelector =
  | { type: 'operators'; operatorIds: string[] }
  | { type: 'rarities'; rarities: OperatorRarity[] }
  | { type: 'classes'; classes: OperatorClass[] }
  | { type: 'subclasses'; subclassIds: string[] }
  | { type: 'factions'; factionIds: string[] }
  | { type: 'races'; raceIds: string[] }

export interface DraftRulebookEligibility {
  allOf: DraftRulebookSelector[]
  anyOf: DraftRulebookSelector[]
  noneOf: DraftRulebookSelector[]
}

export type DraftRulebookPool =
  | { source: 'inherit-global' }
  | { source: 'global-restrictions'; eligibility: DraftRulebookEligibility }
  | { source: 'rulebook-pool'; eligibility: DraftRulebookEligibility }

export type DraftRulebookEconomyRules = Omit<Partial<DraftEconomyRules>, 'operatorCostOverrides'>

export interface DraftRulebookGeneralRules {
  offerSize: number
  maxRounds?: number | null
  actionRules?: PartialDraftActionRules
  economyRules?: DraftRulebookEconomyRules
  pullDistribution?: DraftPullDistribution
}

export interface DraftRulebookOverrides {
  operatorCosts: Record<string, number>
}

export interface DraftRulebook {
  schemaVersion: typeof DRAFT_RULEBOOK_SCHEMA_VERSION
  identifier: DraftRulebookIdentifier
  generalRules: DraftRulebookGeneralRules
  pool: DraftRulebookPool
  overrides: DraftRulebookOverrides
}

export interface DraftRulebookValidationResult {
  valid: boolean
  errors: string[]
}

export interface ResolvedDraftRulebook {
  id: string
  name: string
  revision: string
  offerSize: number
  configuration: ResolvedDraftConfiguration
  pool: DraftRulebookPool
}
