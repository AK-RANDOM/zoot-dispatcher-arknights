import { draftPrices1101 } from './draftPrices1101'
import { DRAFT_OFFER_SIZE } from '../draft/draft'
import { arknightsBucketForRarity, type DraftPullDistribution } from '../draft/draftDistribution'
import { operatorRarities } from '../operators/operator'
import { DRAFT_RULEBOOK_SCHEMA_VERSION, type DraftRulebook } from './types'

export const STANDARD_DRAFT_RULEBOOK_ID = 'builtin:standard-draft' as const
export const SIMPLE_WEIGHTED_DRAFT_RULEBOOK_ID = 'builtin:simple-weighted' as const

function weightedHeadhuntingBuckets(
  weights: Record<'3' | '4' | '5' | '6', number>,
): DraftPullDistribution {
  return {
    type: 'custom',
    buckets: Object.entries(weights).map(([id, weight]) => ({
      id,
      weight,
      rarities: operatorRarities.filter((rarity) => arknightsBucketForRarity(rarity) === id),
    })),
  }
}

export const STANDARD_DRAFT_RULEBOOK: DraftRulebook = {
  schemaVersion: DRAFT_RULEBOOK_SCHEMA_VERSION,
  identifier: {
    id: STANDARD_DRAFT_RULEBOOK_ID,
    name: 'Simple Draft',
    description: 'Plain pick 1 of 3 using the current Global Pool.',
    createdAt: '2026-10-05T00:00:00.000Z',
    revision: '1',
  },
  generalRules: {
    offerSize: DRAFT_OFFER_SIZE,
    actionRules: {
      hold: { enabled: false },
      forfeit: { enabled: false },
      reroll: { enabled: false },
      slotExpansion: { enabled: false },
    },
    capacityRules: { enabled: false },
    economyRules: { enabled: false },
    pullDistribution: { type: 'equal' },
  },
  pool: { source: 'inherit-global' },
  overrides: { operatorCosts: {} },
  interactions: [],
}

export const SIMPLE_WEIGHTED_DRAFT_RULEBOOK: DraftRulebook = {
  ...STANDARD_DRAFT_RULEBOOK,
  identifier: {
    id: SIMPLE_WEIGHTED_DRAFT_RULEBOOK_ID,
    name: 'Simple Weighted',
    description: 'Pick 1 of 4 from the current Global Pool with custom rarity weights.',
    createdAt: '2026-11-08T00:00:00.000Z',
    revision: '2',
  },
  generalRules: {
    ...STANDARD_DRAFT_RULEBOOK.generalRules,
    offerSize: 4,
    pullDistribution: weightedHeadhuntingBuckets({ '3': 38, '4': 32, '5': 24, '6': 6 }),
  },
}

function currentPreset(
  id: string,
  name: string,
  description: string,
  offerSize: number,
  pullDistribution: DraftPullDistribution,
  startingPoints: number,
  charges: number,
): DraftRulebook {
  return {
    schemaVersion: DRAFT_RULEBOOK_SCHEMA_VERSION,
    identifier: {
      id,
      name,
      description,
      createdAt: '2026-12-31T00:00:00.000Z',
      revision: '1.10.1',
    },
    generalRules: {
      offerSize,
      pullDistribution,
      maxRounds: 15,
      actionRules: {
        hold: {
          enabled: true,
          perRoundLimit: 1,
          perDraftLimit: null,
          cooldownRounds: 0,
          discardUnheldOffer: false,
        },
        forfeit: {
          enabled: true,
          perRoundLimit: 1,
          perDraftLimit: null,
          cooldownRounds: 0,
          discardOffer: false,
        },
        reroll: {
          enabled: true,
          perRoundLimit: null,
          perDraftLimit: charges,
          cooldownRounds: 0,
          discardOffer: true,
        },
        slotExpansion: {
          enabled: false,
          perRoundLimit: null,
          perDraftLimit: null,
          cooldownRounds: 0,
        },
      },
      capacityRules: {
        enabled: true,
        startingActiveSlots: 12,
        overflowSlots: 0,
        maxActiveSlots: 12,
      },
      economyRules: {
        enabled: true,
        startingPoints,
        rarityCosts: { 1: 7, 2: 4, 3: 3, 4: 0, 5: -6, 6: -55 },
        forfeitRebate: 6,
        rerollCost: 0,
        holdCost: -3,
        holdUpkeep: { mode: 'static', cost: -1, includeForfeit: true },
        slotExpansionCost: 0,
      },
    },
    pool: { source: 'inherit-global' },
    overrides: { operatorCosts: { ...draftPrices1101 } },
    interactions: [],
  }
}

export const HEADHUNTING_PRESET = currentPreset(
  'builtin:arknights-headhunting:1.10.1',
  'Arknights Headhunting',
  '#58 Arknights-like appearance-scarcity balance preset.',
  5,
  { type: 'arknights', firstTenActualFiveStarGuarantee: true },
  45,
  2,
)

export const LAX_PRESET = currentPreset(
  'builtin:dev-lax:1.10.1',
  'ZOOT Lax',
  '#58 high-steering balance preset.',
  4,
  weightedHeadhuntingBuckets({ '3': 15, '4': 40, '5': 30, '6': 15 }),
  55,
  4,
)

export const STRICT_PRESET = currentPreset(
  'builtin:dev-strict:1.10.1',
  'ZOOT Strict',
  '#58 scarcity-oriented balance preset.',
  3,
  weightedHeadhuntingBuckets({ '3': 20, '4': 45, '5': 25, '6': 10 }),
  35,
  3,
)

export const BUILT_IN_DRAFT_RULEBOOKS: readonly DraftRulebook[] = [
  STANDARD_DRAFT_RULEBOOK,
  SIMPLE_WEIGHTED_DRAFT_RULEBOOK,
  HEADHUNTING_PRESET,
  LAX_PRESET,
  STRICT_PRESET,
]

// Only rewrite known built-in selections. User library IDs and frozen History stay intact.
export function migrateDraftSelection(id: unknown): string {
  switch (id) {
    case 'builtin:arknights-headhunting':
      return HEADHUNTING_PRESET.identifier.id
    case 'builtin:dev-lax':
      return LAX_PRESET.identifier.id
    case 'builtin:dev-strict':
      return STRICT_PRESET.identifier.id
    default:
      return typeof id === 'string' && id.length > 0 ? id : STANDARD_DRAFT_RULEBOOK_ID
  }
}

export function visibleDraftRulebook(id: string): DraftRulebook {
  const currentId = migrateDraftSelection(id)
  return (
    BUILT_IN_DRAFT_RULEBOOKS.find((book) => book.identifier.id === currentId) ??
    STANDARD_DRAFT_RULEBOOK
  )
}
