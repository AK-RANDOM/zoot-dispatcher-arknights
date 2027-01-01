import { resolveDraftConfiguration, validateDraftConfiguration } from '../draft/draft'
import { operatorRarities, type OperatorRarity } from '../operators/operator'
import {
  DRAFT_RULEBOOK_SCHEMA_VERSION,
  type DraftRulebook,
  type DraftRulebookValidationResult,
} from './types'
import { validateDraftRulebookEligibility } from './selectors'
import { checkKeys, isRecord, nonEmptyString, validateStringList } from './validationHelpers'

function finiteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function validatePool(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push('rulebook.pool must be an object.')
    return
  }
  if (value.source === 'inherit-global') {
    checkKeys(value, ['source'], 'rulebook.pool', errors)
    return
  }
  if (value.source === 'global-restrictions' || value.source === 'rulebook-pool') {
    checkKeys(value, ['source', 'eligibility'], 'rulebook.pool', errors)
    validateDraftRulebookEligibility(value.eligibility, 'rulebook.pool.eligibility', errors)
    return
  }
  errors.push('rulebook.pool.source must be inherit-global, global-restrictions, or rulebook-pool.')
}

function validateActionRules(value: unknown, errors: string[]): void {
  const path = 'rulebook.generalRules.actionRules'
  if (!isRecord(value)) {
    errors.push(path + ' must be an object.')
    return
  }
  checkKeys(value, ['hold', 'forfeit', 'reroll'], path, errors)
  for (const key of ['hold', 'forfeit', 'reroll'] as const) {
    const rule = value[key]
    if (rule === undefined) continue
    const name = path + '.' + key
    if (!isRecord(rule)) {
      errors.push(name + ' must be an object.')
      continue
    }
    if (key === 'reroll') {
      checkKeys(rule, ['charges'], name, errors)
      if (!Number.isSafeInteger(rule.charges) || Number(rule.charges) < 0)
        errors.push(name + '.charges must be a non-negative integer.')
    } else {
      checkKeys(rule, ['enabled'], name, errors)
      if (typeof rule.enabled !== 'boolean') errors.push(name + '.enabled must be boolean.')
    }
  }
}
function validateRateUp(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object.`)
    return
  }
  checkKeys(value, ['share', 'featuredOperatorIds'], path, errors)
  if (!finiteNumber(value.share) || value.share < 0 || value.share > 1) {
    errors.push(`${path}.share must be between 0 and 1.`)
  }
  validateStringList(value.featuredOperatorIds, `${path}.featuredOperatorIds`, errors, false)
}

function validateDistribution(value: unknown, errors: string[]): void {
  const path = 'rulebook.generalRules.pullDistribution'
  if (!isRecord(value)) {
    errors.push(`${path} must be an object.`)
    return
  }
  if (value.type === 'equal') {
    checkKeys(value, ['type'], path, errors)
    return
  }
  if (value.type === 'arknights') {
    checkKeys(value, ['type', 'rateUps', 'firstTenActualFiveStarGuarantee'], path, errors)
    if (
      value.firstTenActualFiveStarGuarantee !== undefined &&
      typeof value.firstTenActualFiveStarGuarantee !== 'boolean'
    ) {
      errors.push(`${path}.firstTenActualFiveStarGuarantee must be boolean.`)
    }
    if (value.rateUps !== undefined) {
      if (!isRecord(value.rateUps)) errors.push(`${path}.rateUps must be an object.`)
      else
        for (const [bucketId, rateUp] of Object.entries(value.rateUps)) {
          validateRateUp(rateUp, `${path}.rateUps.${bucketId}`, errors)
        }
    }
    return
  }
  if (value.type !== 'custom') {
    errors.push(`${path}.type must be equal, arknights, or custom.`)
    return
  }

  checkKeys(value, ['type', 'buckets'], path, errors)
  if (!Array.isArray(value.buckets)) {
    errors.push(`${path}.buckets must be an array.`)
    return
  }
  const bucketIds = new Set<string>()
  const rarityMembership = new Map<number, string>()
  let hasPositiveBucket = false
  value.buckets.forEach((bucket, index) => {
    const bucketPath = `${path}.buckets[${index}]`
    if (!isRecord(bucket)) {
      errors.push(`${bucketPath} must be an object.`)
      return
    }
    checkKeys(bucket, ['id', 'weight', 'rarities', 'rateUp'], bucketPath, errors)
    if (!nonEmptyString(bucket.id)) errors.push(`${bucketPath}.id must be a non-empty string.`)
    else if (bucketIds.has(bucket.id))
      errors.push(`${path}.buckets must use unique IDs; duplicate ${bucket.id}.`)
    else bucketIds.add(bucket.id)
    if (!finiteNumber(bucket.weight) || bucket.weight < 0) {
      errors.push(`${bucketPath}.weight must be a non-negative finite number.`)
    }
    if (!Array.isArray(bucket.rarities)) errors.push(`${bucketPath}.rarities must be an array.`)
    else {
      if (finiteNumber(bucket.weight) && bucket.weight > 0 && bucket.rarities.length > 0)
        hasPositiveBucket = true
      for (const rarity of bucket.rarities) {
        if (!operatorRarities.includes(rarity as OperatorRarity)) {
          errors.push(`${bucketPath} contains unsupported rarity ${String(rarity)}.`)
          continue
        }
        const existing = rarityMembership.get(rarity as number)
        if (existing) {
          errors.push(
            `${path}: rarity ${String(rarity)} belongs to multiple buckets: ${existing}, ${String(bucket.id)}.`,
          )
        } else rarityMembership.set(rarity as number, String(bucket.id))
      }
    }
    if (bucket.rateUp !== undefined) validateRateUp(bucket.rateUp, `${bucketPath}.rateUp`, errors)
  })
  for (const rarity of operatorRarities) {
    if (!rarityMembership.has(rarity))
      errors.push(`${path}: rarity ${rarity} must belong to exactly one custom bucket.`)
  }
  if (!hasPositiveBucket)
    errors.push(`${path} requires at least one non-empty positive-weight bucket.`)
}

function validateEconomyRules(value: unknown, errors: string[]): void {
  const path = 'rulebook.generalRules.economyRules'
  if (!isRecord(value)) {
    errors.push(`${path} must be an object.`)
    return
  }
  checkKeys(
    value,
    ['enabled', 'startingPoints', 'rarityCosts', 'forfeitRebate', 'holdCost', 'holdUpkeep'],
    path,
    errors,
  )
  if (value.enabled !== undefined && typeof value.enabled !== 'boolean')
    errors.push(`${path}.enabled must be boolean.`)
  for (const key of ['startingPoints', 'forfeitRebate', 'holdCost', 'holdUpkeep'] as const) {
    const amount = value[key]
    if (
      amount !== undefined &&
      (!finiteNumber(amount) ||
        (key === 'startingPoints' || key === 'forfeitRebate' ? amount < 0 : amount > 0))
    ) {
      errors.push(`${path}.${key} has an invalid signed Budget value.`)
    }
  }
  if (value.rarityCosts !== undefined) {
    if (!isRecord(value.rarityCosts)) errors.push(`${path}.rarityCosts must be an object.`)
    else
      for (const [rarity, cost] of Object.entries(value.rarityCosts)) {
        if (!operatorRarities.includes(Number(rarity) as OperatorRarity)) {
          errors.push(`${path}.rarityCosts.${rarity} uses an unsupported rarity.`)
        }
        if (!finiteNumber(cost))
          errors.push(`${path}.rarityCosts.${rarity} must be a finite number.`)
      }
  }
}

function validateGeneralRules(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push('rulebook.generalRules must be an object.')
    return
  }
  checkKeys(
    value,
    ['offerSize', 'maxRounds', 'actionRules', 'economyRules', 'pullDistribution'],
    'rulebook.generalRules',
    errors,
  )
  if (!Number.isInteger(value.offerSize) || (value.offerSize as number) < 1) {
    errors.push('rulebook.generalRules.offerSize must be a positive integer.')
  }
  if (
    value.maxRounds !== undefined &&
    value.maxRounds !== null &&
    (!Number.isInteger(value.maxRounds) || (value.maxRounds as number) < 1)
  ) {
    errors.push('rulebook.generalRules.maxRounds must be null or a positive integer.')
  }
  if (value.actionRules !== undefined) validateActionRules(value.actionRules, errors)
  if (value.economyRules !== undefined) validateEconomyRules(value.economyRules, errors)
  if (value.pullDistribution !== undefined) validateDistribution(value.pullDistribution, errors)
}

function validateIdentifier(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push('rulebook.identifier must be an object.')
    return
  }
  checkKeys(
    value,
    ['id', 'name', 'description', 'createdAt', 'revision'],
    'rulebook.identifier',
    errors,
  )
  for (const key of ['id', 'name', 'revision'] as const) {
    if (!nonEmptyString(value[key]))
      errors.push(`rulebook.identifier.${key} must be a non-empty string.`)
  }
  if (typeof value.description !== 'string')
    errors.push('rulebook.identifier.description must be a string.')
  if (typeof value.createdAt !== 'string') {
    errors.push('rulebook.identifier.createdAt must be a canonical ISO-8601 timestamp.')
  } else {
    const createdAt = new Date(value.createdAt)
    if (Number.isNaN(createdAt.valueOf()) || createdAt.toISOString() !== value.createdAt) {
      errors.push('rulebook.identifier.createdAt must be a canonical ISO-8601 timestamp.')
    }
  }
}

function validateOverrides(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push('rulebook.overrides must be an object.')
    return
  }
  checkKeys(value, ['operatorCosts'], 'rulebook.overrides', errors)
  if (!isRecord(value.operatorCosts)) {
    errors.push('rulebook.overrides.operatorCosts must be an object.')
    return
  }
  for (const [operatorId, cost] of Object.entries(value.operatorCosts)) {
    if (!nonEmptyString(operatorId) || !finiteNumber(cost)) {
      errors.push(`rulebook.overrides.operatorCosts.${operatorId} must be a finite number.`)
    }
  }
}

export function validateDraftRulebook(value: unknown): DraftRulebookValidationResult {
  const errors: string[] = []
  if (!isRecord(value)) return { valid: false, errors: ['Draft Rulebook must be an object.'] }

  checkKeys(
    value,
    ['schemaVersion', 'identifier', 'generalRules', 'pool', 'overrides'],
    'rulebook',
    errors,
  )
  if (value.schemaVersion !== DRAFT_RULEBOOK_SCHEMA_VERSION) {
    errors.push(
      `Unsupported Draft Rulebook version. rulebook.schemaVersion must be ${DRAFT_RULEBOOK_SCHEMA_VERSION}.`,
    )
  }
  validateIdentifier(value.identifier, errors)
  validateGeneralRules(value.generalRules, errors)
  validatePool(value.pool, errors)
  validateOverrides(value.overrides, errors)

  if (errors.length === 0) {
    const rulebook = value as unknown as DraftRulebook
    try {
      validateDraftConfiguration(
        resolveDraftConfiguration({
          offerSize: rulebook.generalRules.offerSize,
          maxRounds: rulebook.generalRules.maxRounds,
          actionRules: rulebook.generalRules.actionRules,
          economyRules: {
            ...rulebook.generalRules.economyRules,
            operatorCostOverrides: rulebook.overrides.operatorCosts,
          },
          pullDistribution: rulebook.generalRules.pullDistribution,
        }),
      )
    } catch (reason) {
      errors.push(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return { valid: errors.length === 0, errors }
}

export function assertValidDraftRulebook(value: unknown): asserts value is DraftRulebook {
  const validation = validateDraftRulebook(value)
  if (!validation.valid) {
    throw new Error(`Invalid Draft Rulebook: ${validation.errors.join(' ')}`)
  }
}
