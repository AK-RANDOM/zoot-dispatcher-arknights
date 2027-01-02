import { interfaceLocale } from '../../../shared/localization/interfaceText'
import { normalizeDailyChallengeLog } from '../features/daily-challenge/dailyChallengeLog'
import { normalizeDraftConfirmationMode } from '../features/dispatch/draft/draftConfirmationPolicy'
import type { DraftRulebook } from '../../../shared/draft/draftRulebook'
import { cloneGarrison, type Garrison, type GarrisonStage } from '../../../shared/garrison/garrison'
import {
  DRAFT_PRICING_PROFILE_SCHEMA_VERSION,
  validateDraftPricingProfile,
  type DraftPricingProfile,
} from '../../../shared/draft/draftPricingProfile'
import {
  STANDARD_DRAFT_RULEBOOK_ID,
  migrateDraftSelection,
} from '../../../shared/draft/draftRulebook'
import { cloneSquadConfiguration, type StoredSquadPreset } from '../../../shared/squad/presets'
import {
  createDefaultOperatorPreferences,
  normalizeOperatorPreferences,
} from '../../../shared/operators/operatorPool'

import { operatorGenders } from '../../../shared/operators/operator'
import { normalizeSquadHistory } from '../../../shared/history/squadHistory'
import {
  RENDERER_PERSISTENCE_VERSION,
  RulebookLibraryEntry,
  RendererPersistenceState,
  StorageLike,
} from './rendererPersistenceTypes'

export const LEGACY_OPERATOR_PREFERENCES_KEY = 'arknights-randomizer:operator-preferences:v1'

export const LEGACY_SQUAD_PRESETS_KEY = 'arknights-randomizer:squad-presets:v1'

export const LEGACY_BOUND_WARNING_KEY = 'arknights-randomizer:dismiss-bound-reset-warning'

export const LEGACY_PRESET_WARNING_KEY = 'arknights-randomizer:dismiss-preset-replace-warning'

export const LEGACY_SELECTED_RULEBOOK_KEY = 'arknights-randomizer:selected-draft-rulebook:v1'

export const LEGACY_RULEBOOK_LIBRARY_KEY = 'arknights-randomizer:draft-rulebooks:v1'

export const LEGACY_RULEBOOK_IMPORTED_IDS_KEY = 'arknights-randomizer:draft-rulebooks:imported:v1'

export const LEGACY_RACE_FILTER_KEY = 'arknights-randomizer:race-filter:v1'

export const LEGACY_ARTWORK_PREFERENCE_KEY = 'arknights-randomizer:operator-artwork:v1'

export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') continue
    const normalized = item.trim()
    if (!normalized || seen.has(normalized)) continue
    seen.add(normalized)
    result.push(normalized)
  }
  return result
}

export function isStoredPreset(value: unknown): value is StoredSquadPreset {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<StoredSquadPreset>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    candidate.builtIn === false &&
    !!candidate.configuration &&
    typeof candidate.configuration === 'object'
  )
}

export function normalizeSquadPresets(value: unknown): StoredSquadPreset[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: StoredSquadPreset[] = []
  for (const candidate of value) {
    if (!isStoredPreset(candidate) || seen.has(candidate.id)) continue
    seen.add(candidate.id)
    result.push(
      cloneJson({
        ...candidate,
        builtIn: false,
        configuration: cloneSquadConfiguration(candidate.configuration),
      }),
    )
  }
  return result
}

export function normalizeGarrisons(value: unknown): Garrison[] {
  if (!Array.isArray(value)) return []
  const seenGarrisons = new Set<string>()
  const result: Garrison[] = []
  for (const candidate of value) {
    if (!isRecord(candidate)) continue
    if (typeof candidate.id !== 'string' || !candidate.id.trim() || seenGarrisons.has(candidate.id))
      continue
    if (
      typeof candidate.name !== 'string' ||
      typeof candidate.duplicateOperatorsAllowed !== 'boolean'
    )
      continue
    if (!Array.isArray(candidate.stages)) continue

    const seenStages = new Set<string>()
    const stages: GarrisonStage[] = []
    let valid = true
    for (const stageCandidate of candidate.stages) {
      if (!isRecord(stageCandidate)) {
        valid = false
        break
      }
      if (
        typeof stageCandidate.id !== 'string' ||
        !stageCandidate.id.trim() ||
        seenStages.has(stageCandidate.id) ||
        typeof stageCandidate.name !== 'string' ||
        !Array.isArray(stageCandidate.operatorIds)
      ) {
        valid = false
        break
      }
      seenStages.add(stageCandidate.id)
      stages.push({
        id: stageCandidate.id,
        ...(typeof stageCandidate.baseStageId === 'string' &&
        /^[a-z0-9_-]+$/i.test(stageCandidate.baseStageId)
          ? { baseStageId: stageCandidate.baseStageId }
          : {}),
        name: stageCandidate.name,
        operatorIds: stringList(stageCandidate.operatorIds),
      })
    }
    if (!valid) continue

    seenGarrisons.add(candidate.id)
    result.push(
      cloneGarrison({
        id: candidate.id,
        name: candidate.name,
        duplicateOperatorsAllowed: candidate.duplicateOperatorsAllowed,
        stages,
      }),
    )
  }
  return result
}

export function isEditableRulebookDocument(value: unknown): value is DraftRulebook {
  if (!isRecord(value) || !isRecord(value.identifier) || !isRecord(value.generalRules)) return false
  if (!isRecord(value.pool) || !isRecord(value.overrides)) return false

  const identifier = value.identifier
  if (typeof identifier.id !== 'string' || identifier.id.length === 0) return false
  if (typeof identifier.name !== 'string' || typeof identifier.description !== 'string')
    return false
  if (typeof identifier.createdAt !== 'string' || typeof identifier.revision !== 'string')
    return false

  if (!isRecord(value.overrides.operatorCosts)) return false
  if (value.pool.source === 'inherit-global') return true
  if (value.pool.source !== 'global-restrictions' && value.pool.source !== 'rulebook-pool')
    return false
  if (!isRecord(value.pool.eligibility)) return false
  return (
    Array.isArray(value.pool.eligibility.allOf) &&
    Array.isArray(value.pool.eligibility.anyOf) &&
    Array.isArray(value.pool.eligibility.noneOf)
  )
}

export function migrateEditableRulebookDocument(value: unknown): DraftRulebook | null {
  const candidate = value
  if (!isEditableRulebookDocument(candidate)) return null
  return cloneJson(candidate) as DraftRulebook
}

export function normalizeRulebookEntries(value: unknown): RulebookLibraryEntry[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: RulebookLibraryEntry[] = []
  for (const candidate of value) {
    if (!candidate || typeof candidate !== 'object') continue
    const entry = candidate as Partial<RulebookLibraryEntry>
    const document = migrateEditableRulebookDocument(entry.document)
    if (!document) continue
    if (document.identifier.id === STANDARD_DRAFT_RULEBOOK_ID) continue
    if (seen.has(document.identifier.id)) continue
    const origin = entry.origin === 'imported' ? 'imported' : 'local'
    seen.add(document.identifier.id)
    result.push({
      document,
      origin,
      editor: {
        lastEditedAt:
          typeof entry.editor?.lastEditedAt === 'string' ? entry.editor.lastEditedAt : null,
      },
    })
  }
  return result
}

export function normalizePricingProfiles(value: unknown): DraftPricingProfile[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: DraftPricingProfile[] = []
  for (const candidate of value) {
    if (!isRecord(candidate)) continue
    const profile = cloneJson(candidate) as Partial<DraftPricingProfile>
    if (profile.schemaVersion !== DRAFT_PRICING_PROFILE_SCHEMA_VERSION) continue
    if (typeof profile.id !== 'string' || profile.id.length === 0 || seen.has(profile.id)) continue
    if (typeof profile.name !== 'string' || typeof profile.description !== 'string') continue
    if (typeof profile.createdAt !== 'string' || typeof profile.revision !== 'string') continue
    if (!isRecord(profile.operatorCosts)) continue
    const normalized = profile as DraftPricingProfile
    if (validateDraftPricingProfile(normalized).length > 0) continue
    seen.add(normalized.id)
    result.push(normalized)
  }
  return result
}

export function createDefaultRendererPersistenceState(): RendererPersistenceState {
  return {
    version: RENDERER_PERSISTENCE_VERSION,
    theme: 'rhodes',
    interfaceLocale: 'en',
    standardLoadout: { skills: false, modules: false, special: false },
    cardReveal: 'click',
    operatorPreferences: createDefaultOperatorPreferences(),
    squadPresets: [],
    dailyChallengeLog: [],
    squadHistory: normalizeSquadHistory(null),
    garrisons: [],
    dismissedWarnings: [],
    selectedDraftRulebookId: STANDARD_DRAFT_RULEBOOK_ID,
    raceExcludedIds: [],
    genderExcludedIds: [],
    operatorArtwork: 'e2',
    draftConfirmationMode: 'run',
    confirmDraftActions: true,
    rulebookLibrary: [],
    pricingProfiles: [],
  }
}

export function normalizeRendererPersistence(value: unknown): RendererPersistenceState {
  const defaults = createDefaultRendererPersistenceState()
  if (!value || typeof value !== 'object') return defaults
  const candidate = value as Partial<RendererPersistenceState>
  if (candidate.version !== RENDERER_PERSISTENCE_VERSION) return defaults
  return {
    version: RENDERER_PERSISTENCE_VERSION,
    theme:
      candidate.theme === 'zoot' || candidate.theme === 'stronghold' ? candidate.theme : 'rhodes',
    operatorPreferences: normalizeOperatorPreferences(candidate.operatorPreferences),
    interfaceLocale: interfaceLocale(candidate.interfaceLocale),
    standardLoadout: {
      skills: candidate.standardLoadout?.skills === true,
      modules: candidate.standardLoadout?.modules === true,
      special: candidate.standardLoadout?.special === true,
    },
    cardReveal: candidate.cardReveal === 'hover' ? 'hover' : 'click',
    squadPresets: normalizeSquadPresets(candidate.squadPresets),
    dailyChallengeLog: normalizeDailyChallengeLog(candidate.dailyChallengeLog),
    squadHistory: normalizeSquadHistory(candidate.squadHistory),
    garrisons: normalizeGarrisons(candidate.garrisons),
    dismissedWarnings: stringList(candidate.dismissedWarnings),
    selectedDraftRulebookId: migrateDraftSelection(candidate.selectedDraftRulebookId),
    raceExcludedIds: stringList(candidate.raceExcludedIds),
    genderExcludedIds: operatorGenders.filter((id) =>
      stringList(candidate.genderExcludedIds).includes(id),
    ),
    operatorArtwork: candidate.operatorArtwork === 'e1' ? 'e1' : 'e2',
    draftConfirmationMode: normalizeDraftConfirmationMode(
      candidate.draftConfirmationMode,
      candidate.confirmDraftActions !== false,
    ),
    confirmDraftActions: candidate.confirmDraftActions !== false,
    rulebookLibrary: normalizeRulebookEntries(candidate.rulebookLibrary),
    pricingProfiles: normalizePricingProfiles(candidate.pricingProfiles),
  }
}

export function parseJson(raw: string | null): unknown {
  if (!raw) return null
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

export function legacySquadPresets(storage: StorageLike): StoredSquadPreset[] {
  const parsed = parseJson(storage.getItem(LEGACY_SQUAD_PRESETS_KEY))
  if (!parsed || typeof parsed !== 'object') return []
  const envelope = parsed as { version?: unknown; presets?: unknown }
  return envelope.version === 1 ? normalizeSquadPresets(envelope.presets) : []
}

export function legacyRulebookEntries(storage: StorageLike): RulebookLibraryEntry[] {
  const parsed = parseJson(storage.getItem(LEGACY_RULEBOOK_LIBRARY_KEY))
  if (!parsed || typeof parsed !== 'object') return []
  const envelope = parsed as { version?: unknown; rulebooks?: unknown }
  if (envelope.version !== 1 || !Array.isArray(envelope.rulebooks)) return []
  const imported = new Set(stringList(parseJson(storage.getItem(LEGACY_RULEBOOK_IMPORTED_IDS_KEY))))
  return normalizeRulebookEntries(
    envelope.rulebooks.map((document) => ({
      document,
      origin:
        isEditableRulebookDocument(document) && imported.has(document.identifier.id)
          ? 'imported'
          : 'local',
      editor: { lastEditedAt: null },
    })),
  )
}

export function legacyRaceExclusions(storage: StorageLike): string[] {
  const parsed = parseJson(storage.getItem(LEGACY_RACE_FILTER_KEY))
  if (!parsed || typeof parsed !== 'object') return []
  const envelope = parsed as { version?: unknown; excludedIds?: unknown }
  return envelope.version === 1 ? stringList(envelope.excludedIds) : []
}

export function migrateLegacyRendererPersistence(storage: StorageLike): RendererPersistenceState {
  const defaults = createDefaultRendererPersistenceState()
  const rawPreferences = parseJson(storage.getItem(LEGACY_OPERATOR_PREFERENCES_KEY))
  const dismissedWarnings = [LEGACY_BOUND_WARNING_KEY, LEGACY_PRESET_WARNING_KEY].filter(
    (key) => storage.getItem(key) === '1',
  )
  const selectedDraftRulebookId = storage.getItem(LEGACY_SELECTED_RULEBOOK_KEY)
  return {
    ...defaults,
    operatorPreferences: normalizeOperatorPreferences(rawPreferences),
    squadPresets: legacySquadPresets(storage),
    dismissedWarnings,
    selectedDraftRulebookId: migrateDraftSelection(selectedDraftRulebookId),
    raceExcludedIds: legacyRaceExclusions(storage),
    operatorArtwork: storage.getItem(LEGACY_ARTWORK_PREFERENCE_KEY) === 'e1' ? 'e1' : 'e2',
    rulebookLibrary: legacyRulebookEntries(storage),
  }
}
