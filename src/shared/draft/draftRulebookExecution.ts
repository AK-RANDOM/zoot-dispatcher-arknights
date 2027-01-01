import type { Operator } from '../operators/operator'
import { type ResolvedDraftConfiguration } from './draft'
import {
  resolveDraftRulebook,
  serializeDraftRulebook,
  validateDraftRulebook,
  type DraftRulebook,
  type DraftRulebookValidationResult,
} from './draftRulebook'
import { resolveDraftRulebookPool } from './draftRulebookPool'

export interface DraftRulebookExecutionResolution {
  valid: boolean
  validation: DraftRulebookValidationResult
  pool: Operator[]
  configuration: ResolvedDraftConfiguration | null
  identityKey: string
  poolSourceLabel: string
}

export function draftRulebookPoolSourceLabel(rulebook: DraftRulebook): string {
  switch (rulebook.pool.source) {
    case 'inherit-global':
      return 'Inherit Global Pool'
    case 'global-restrictions':
      return 'Global Pool + Rulebook Restrictions'
    case 'rulebook-pool':
      return 'Rulebook Pool'
  }
}

/**
 * Converts a portable Rulebook into the exact runtime inputs used by Draft execution.
 * Invalid in-progress documents never leak a fallback/default configuration into play.
 */
export function resolveDraftRulebookExecution(
  rulebook: DraftRulebook,
  datasetOperators: readonly Operator[],
  globalPool: readonly Operator[],
): DraftRulebookExecutionResolution {
  const validation = validateDraftRulebook(rulebook)
  const serializedRulebook = validation.valid ? serializeDraftRulebook(rulebook) : null
  const invalidIdentityKey = `${rulebook.identifier.id}:${rulebook.identifier.revision}:invalid`

  if (!validation.valid || serializedRulebook === null) {
    return {
      valid: false,
      validation,
      pool: [],
      configuration: null,
      identityKey: invalidIdentityKey,
      poolSourceLabel: draftRulebookPoolSourceLabel(rulebook),
    }
  }

  const resolved = resolveDraftRulebook(rulebook)
  const pool = resolveDraftRulebookPool(rulebook.pool, datasetOperators, globalPool)
  const configuration = resolved.configuration
  return {
    valid: true,
    validation,
    pool,
    configuration,
    identityKey: serializedRulebook,
    poolSourceLabel: draftRulebookPoolSourceLabel(rulebook),
  }
}
