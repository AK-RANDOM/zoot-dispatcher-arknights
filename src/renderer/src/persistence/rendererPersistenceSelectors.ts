import {
  normalizeDailyChallengeLog,
  type DailyChallengeLogEntry,
} from '../features/daily-challenge/dailyChallengeLog'
import {
  normalizeDraftConfirmationMode,
  type DraftConfirmationMode,
} from '../features/dispatch/draft/draftConfirmationPolicy'

import { cloneGarrison, type Garrison } from '../../../shared/garrison/garrison'

import { STANDARD_DRAFT_RULEBOOK_ID } from '../../../shared/draft/draftRulebook'

import { type StoredSquadPreset } from '../../../shared/squad/presets'
import {
  normalizeOperatorPreferences,
  type OperatorPreferences,
} from '../../../shared/operators/operatorPool'
import type { PromotionArt } from '../../../shared/artwork/portraits'
import { operatorGenders, type OperatorGender } from '../../../shared/operators/operator'
import {
  upsertNormalizedSquadHistory,
  type SquadHistory,
  type SquadHistoryEntry,
} from '../../../shared/history/squadHistory'
import { RENDERER_PERSISTENCE_KEY, AppTheme, StorageLike } from './rendererPersistenceTypes'
import {
  cloneJson,
  stringList,
  normalizeSquadPresets,
  normalizeGarrisons,
  normalizeRendererPersistence,
} from './rendererPersistenceMigration'
import { readRendererPersistence, updateNormalizedSections } from './rendererPersistenceStorage'

export function loadAppTheme(): AppTheme {
  return readRendererPersistence().theme
}

export function saveAppTheme(theme: AppTheme, storage?: StorageLike): void {
  updateNormalizedSections(
    () => ({
      theme: theme === 'zoot' || theme === 'stronghold' ? theme : 'rhodes',
    }),
    storage,
  )
}

export function saveRendererOperatorPreferences(preferences: OperatorPreferences): void {
  updateNormalizedSections(() => ({
    operatorPreferences: normalizeOperatorPreferences(preferences),
  }))
}

export function loadUserSquadPresets(): StoredSquadPreset[] {
  return cloneJson(readRendererPersistence().squadPresets)
}

export function loadSquadHistory(storage?: StorageLike): SquadHistory {
  return cloneJson(readRendererPersistence(storage).squadHistory)
}

export function saveSquadHistoryEntry(entry: SquadHistoryEntry, storage?: StorageLike): void {
  updateNormalizedSections(
    (state) => ({
      squadHistory: upsertNormalizedSquadHistory(state.squadHistory, entry),
    }),
    storage,
  )
}

export function saveUserSquadPresets(presets: readonly StoredSquadPreset[]): void {
  updateNormalizedSections(() => ({
    squadPresets: normalizeSquadPresets(presets),
  }))
}

export function loadSavedGarrisons(): Garrison[] {
  return readRendererPersistence().garrisons.map(cloneGarrison)
}

export function saveSavedGarrisons(garrisons: readonly Garrison[]): void {
  updateNormalizedSections(() => ({
    garrisons: normalizeGarrisons(garrisons),
  }))
}

export function warningIsDismissed(key: string): boolean {
  return readRendererPersistence().dismissedWarnings.includes(key)
}

export function dismissWarning(key: string): void {
  updateNormalizedSections((state) => ({
    dismissedWarnings: stringList([...state.dismissedWarnings, key]),
  }))
}

export function loadSelectedDraftRulebookId(): string {
  return readRendererPersistence().selectedDraftRulebookId
}

export function saveSelectedDraftRulebookId(selectedDraftRulebookId: string): void {
  updateNormalizedSections(() => ({
    selectedDraftRulebookId:
      typeof selectedDraftRulebookId === 'string' && selectedDraftRulebookId.length > 0
        ? selectedDraftRulebookId
        : STANDARD_DRAFT_RULEBOOK_ID,
  }))
}

export function loadRaceExclusions(): string[] {
  return [...readRendererPersistence().raceExcludedIds]
}

export function loadGenderExclusions(): OperatorGender[] {
  return [...readRendererPersistence().genderExcludedIds]
}

export function saveGenderExclusions(genderExcludedIds: readonly OperatorGender[]): void {
  updateNormalizedSections(() => ({
    genderExcludedIds: operatorGenders.filter((id) => genderExcludedIds.includes(id)),
  }))
}

export function saveRaceExclusions(raceExcludedIds: readonly string[]): void {
  updateNormalizedSections(() => ({
    raceExcludedIds: stringList(raceExcludedIds),
  }))
}

export function loadOperatorArtwork(): PromotionArt {
  return readRendererPersistence().operatorArtwork
}

export function saveOperatorArtwork(operatorArtwork: PromotionArt): void {
  updateNormalizedSections(() => ({
    operatorArtwork: operatorArtwork === 'e1' ? 'e1' : 'e2',
  }))
}

export function loadDraftConfirmationMode(): DraftConfirmationMode {
  return readRendererPersistence().draftConfirmationMode
}

export function saveDraftConfirmationMode(draftConfirmationMode: DraftConfirmationMode): void {
  updateNormalizedSections(() => ({
    draftConfirmationMode: normalizeDraftConfirmationMode(
      draftConfirmationMode,
      draftConfirmationMode !== 'never',
    ),
    confirmDraftActions: draftConfirmationMode !== 'never',
  }))
}

export function loadDailyChallengeLog(storage?: StorageLike): DailyChallengeLogEntry[] {
  return cloneJson(readRendererPersistence(storage).dailyChallengeLog)
}

export function appendDailyChallengeLog(
  entry: DailyChallengeLogEntry,
  storage: StorageLike = window.localStorage,
): boolean {
  updateNormalizedSections(
    (state) => ({
      dailyChallengeLog: normalizeDailyChallengeLog([...state.dailyChallengeLog, entry]),
    }),
    storage,
  )
  try {
    const saved = normalizeRendererPersistence(
      JSON.parse(storage.getItem(RENDERER_PERSISTENCE_KEY) ?? 'null'),
    ).dailyChallengeLog
    return saved.some((e) => e.id === entry.id)
  } catch {
    return false
  }
}

export function removeDailyChallengeLog(
  id: string,
  storage: StorageLike = window.localStorage,
): boolean {
  updateNormalizedSections(
    (state) => ({
      dailyChallengeLog: state.dailyChallengeLog.filter((e) => e.id !== id),
    }),
    storage,
  )
  try {
    const saved = normalizeRendererPersistence(
      JSON.parse(storage.getItem(RENDERER_PERSISTENCE_KEY) ?? 'null'),
    ).dailyChallengeLog
    return !saved.some((e) => e.id === id)
  } catch {
    return false
  }
}

export function setDailyChallengeCompleted(
  date: string,
  completed: boolean,
  storage: StorageLike = window.localStorage,
  mode?: DailyChallengeLogEntry['mode'],
): boolean {
  try {
    updateNormalizedSections(
      (state) => ({
        dailyChallengeLog: [
          ...state.dailyChallengeLog.filter(
            (entry) => entry.mode !== mode || entry.date !== date || entry.outcome !== 'Cleared',
          ),
          ...(completed
            ? [
                {
                  ...(mode ? { mode } : {}),
                  id: crypto.randomUUID(),
                  date,
                  loggedAt: new Date().toISOString(),
                  outcome: 'Cleared' as const,
                  notes: '',
                },
              ]
            : []),
        ],
      }),
      storage,
    )
    const saved = normalizeRendererPersistence(
      JSON.parse(storage.getItem(RENDERER_PERSISTENCE_KEY) ?? 'null'),
    ).dailyChallengeLog
    return (
      saved.some(
        (entry) => entry.mode === mode && entry.date === date && entry.outcome === 'Cleared',
      ) === completed
    )
  } catch {
    return false
  }
}
