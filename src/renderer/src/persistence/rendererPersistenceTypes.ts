import { type DailyChallengeLogEntry } from '../features/daily-challenge/dailyChallengeLog'
import { type DraftConfirmationMode } from '../features/dispatch/draft/draftConfirmationPolicy'
import type { DraftRulebook } from '../../../shared/draft/draftRulebook'
import { type Garrison } from '../../../shared/garrison/garrison'
import { type DraftPricingProfile } from '../../../shared/draft/draftPricingProfile'

import { type StoredSquadPreset } from '../../../shared/squad/presets'
import { type OperatorPreferences } from '../../../shared/operators/operatorPool'
import type { PromotionArt } from '../../../shared/artwork/portraits'
import { type OperatorGender } from '../../../shared/operators/operator'
import { type SquadHistory } from '../../../shared/history/squadHistory'

export const RENDERER_PERSISTENCE_KEY = 'arknights-randomizer:renderer-state:v1'

export const RENDERER_PERSISTENCE_VERSION = 1 as const

export type RulebookOrigin = 'built-in' | 'local' | 'imported'

export type AppTheme = 'rhodes' | 'zoot' | 'stronghold'

export interface RulebookLibraryEntry {
  document: DraftRulebook
  origin: RulebookOrigin
  editor: {
    lastEditedAt: string | null
  }
}

export interface RendererPersistenceState {
  version: typeof RENDERER_PERSISTENCE_VERSION
  theme: AppTheme
  interfaceLocale: string
  standardLoadout: { skills: boolean; modules: boolean; special: boolean }
  cardReveal: 'click' | 'hover'
  operatorPreferences: OperatorPreferences
  squadPresets: StoredSquadPreset[]
  dailyChallengeLog: DailyChallengeLogEntry[]
  squadHistory: SquadHistory
  garrisons: Garrison[]
  dismissedWarnings: string[]
  selectedDraftRulebookId: string
  raceExcludedIds: string[]
  genderExcludedIds: OperatorGender[]
  operatorArtwork: PromotionArt
  draftConfirmationMode: DraftConfirmationMode
  confirmDraftActions: boolean
  rulebookLibrary: RulebookLibraryEntry[]
  pricingProfiles: DraftPricingProfile[]
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
