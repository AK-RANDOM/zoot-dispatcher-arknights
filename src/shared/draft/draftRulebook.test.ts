import { describe, expect, it } from 'vitest'
import { STANDARD_DRAFT_CONFIGURATION } from './draft'
import {
  BUILT_IN_DRAFT_RULEBOOKS,
  DRAFT_RULEBOOK_SCHEMA_VERSION,
  STANDARD_DRAFT_RULEBOOK,
  SIMPLE_WEIGHTED_DRAFT_RULEBOOK,
  deserializeDraftRulebook,
  resolveDraftRulebook,
  serializeDraftRulebook,
  validateDraftRulebook,
  type DraftRulebook,
} from './draftRulebook'

function cloneStandard(): DraftRulebook {
  return deserializeDraftRulebook(serializeDraftRulebook(STANDARD_DRAFT_RULEBOOK))
}

describe('Draft Rulebook foundation', () => {
  it('runs Simple Weighted as a plain four-offer draft with its own rarity weights', () => {
    const weighted = resolveDraftRulebook(SIMPLE_WEIGHTED_DRAFT_RULEBOOK)
    expect(weighted.configuration).toEqual({
      ...STANDARD_DRAFT_CONFIGURATION,
      offerSize: 4,
      pullDistribution: {
        type: 'custom',
        buckets: [
          { id: '3', weight: 38, rarities: [3] },
          { id: '4', weight: 32, rarities: [2, 4] },
          { id: '5', weight: 24, rarities: [1, 5] },
          { id: '6', weight: 6, rarities: [6] },
        ],
      },
    })
    expect(weighted.pool).toEqual({ source: 'inherit-global' })
  })

  it('represents Standard Draft as a portable built-in Rulebook', () => {
    expect(DRAFT_RULEBOOK_SCHEMA_VERSION).toBe(5)
    expect(validateDraftRulebook(STANDARD_DRAFT_RULEBOOK)).toEqual({
      valid: true,
      errors: [],
    })

    const resolved = resolveDraftRulebook(STANDARD_DRAFT_RULEBOOK)
    expect(resolved.configuration).toEqual(STANDARD_DRAFT_CONFIGURATION)
    expect(resolved.offerSize).toBe(3)
    expect(resolved.pool).toEqual({ source: 'inherit-global' })
  })

  it.each(BUILT_IN_DRAFT_RULEBOOKS)(
    'round trips $identifier.name and preserves identity and rules',
    (book) => {
      const decoded = deserializeDraftRulebook(serializeDraftRulebook(book))
      expect(decoded).toEqual(book)
      expect(resolveDraftRulebook(decoded).configuration).toEqual(
        resolveDraftRulebook(book).configuration,
      )
    },
  )
  it.each(['capacityRules', 'pricingProfileId', 'slotExpansionCost'])(
    'rejects removed %s explicitly',
    (field) => {
      const book = cloneStandard()
      expect(
        validateDraftRulebook({
          ...book,
          generalRules: { ...book.generalRules, [field]: {} },
        }).errors.join(' '),
      ).toContain(field)
    },
  )
  it.each([
    { hold: { enabled: true, cooldownRounds: 1 } },
    { forfeit: { enabled: true, discardOffer: true } },
    { slotExpansion: { enabled: true } },
    { reroll: { charges: -1 } },
    { reroll: { charges: 0.1 } },
  ])('rejects invalid or retired actions %o', (actionRules) => {
    const book = cloneStandard()
    expect(
      validateDraftRulebook({ ...book, generalRules: { ...book.generalRules, actionRules } }).valid,
    ).toBe(false)
  })
  it('rejects an interaction even when the rest of the document is current', () => {
    expect(
      validateDraftRulebook({ ...cloneStandard(), interactions: [{ type: 'anchor' }] }).errors.join(
        ' ',
      ),
    ).toContain('interactions')
  })
  it('rejects unsupported schema/features and unknown executable-looking fields', () => {
    const wrongSchema = cloneStandard() as unknown as {
      schemaVersion: number
    } & Record<string, unknown>
    wrongSchema.schemaVersion = 6
    expect(validateDraftRulebook(wrongSchema).valid).toBe(false)

    const variableOffer = cloneStandard()
    variableOffer.generalRules.offerSize = 4
    variableOffer.generalRules.maxRounds = 15
    expect(validateDraftRulebook(variableOffer)).toEqual({
      valid: true,
      errors: [],
    })
    expect(resolveDraftRulebook(variableOffer).configuration).toMatchObject({
      offerSize: 4,
      maxRounds: 15,
    })

    const withScript = cloneStandard() as DraftRulebook & { script?: string }
    withScript.script = 'doSomething()'
    expect(validateDraftRulebook(withScript).errors).toContain('rulebook.script is not supported.')
  })

  it('rejects malformed nested engine rules instead of silently defaulting them', () => {
    const malformedAction = cloneStandard() as unknown as {
      generalRules: { actionRules: unknown }
    }
    malformedAction.generalRules.actionRules = { reroll: 'yes' }
    expect(validateDraftRulebook(malformedAction).errors.join(' ')).toContain(
      'rulebook.generalRules.actionRules.reroll must be an object',
    )

    const malformedCapacity = cloneStandard() as unknown as {
      generalRules: { capacityRules: unknown }
    }
    malformedCapacity.generalRules.capacityRules = { enabled: 'yes' }
    expect(validateDraftRulebook(malformedCapacity).errors.join(' ')).toContain(
      'rulebook.generalRules.capacityRules is not supported',
    )

    const malformedUpkeep = cloneStandard() as unknown as {
      generalRules: { economyRules: unknown }
    }
    malformedUpkeep.generalRules.economyRules = {
      holdUpkeep: { mode: 'escalating', baseCost: -2, escalation: 1 },
    }
    expect(validateDraftRulebook(malformedUpkeep).errors.join(' ')).toContain(
      'holdUpkeep has an invalid signed Budget value',
    )
  })

  it('rejects ambiguous custom probability buckets during import validation', () => {
    const rulebook = cloneStandard()
    rulebook.generalRules.pullDistribution = {
      type: 'custom',
      buckets: [
        { id: 'low', weight: 50, rarities: [1, 2, 3] },
        { id: 'high', weight: 50, rarities: [3, 4, 5, 6] },
      ],
    }

    const validation = validateDraftRulebook(rulebook)
    expect(validation.valid).toBe(false)
    expect(validation.errors.join(' ')).toContain('rarity 3 belongs to multiple buckets')
  })

  it('reports malformed JSON distinctly from an invalid Rulebook document', () => {
    expect(() => deserializeDraftRulebook('{oops')).toThrow('not valid JSON')
    expect(() => deserializeDraftRulebook('{}')).toThrow('Invalid Draft Rulebook')
  })
})
