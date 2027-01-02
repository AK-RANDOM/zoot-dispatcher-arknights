import { describe, expect, it } from 'vitest'
import {
  createDefaultRendererPersistenceState,
  normalizeRendererPersistence,
} from './rendererPersistenceMigration'

describe('card presentation persistence', () => {
  it('upgrades old state without changing the existing theme, pool or presets', () => {
    const original = createDefaultRendererPersistenceState()
    original.theme = 'stronghold'
    original.operatorPreferences.excludedOperatorIds = ['char_test']
    const legacy: Record<string, unknown> = { ...original }
    delete legacy.cardDesign
    delete legacy.cardReveal
    const next = normalizeRendererPersistence(legacy)
    expect(next).not.toHaveProperty('cardDesign')
    expect(next.cardReveal).toBe('click')
    expect(next.theme).toBe('stronghold')
    expect(next.operatorPreferences).toEqual(original.operatorPreferences)
  })
  it('drops the retired design setting, preserves hover and rejects invalid values', () => {
    const saved = normalizeRendererPersistence({
      version: 1,
      cardDesign: 'current',
      cardReveal: 'hover',
    })
    expect(saved).not.toHaveProperty('cardDesign')
    expect(saved.cardReveal).toBe('hover')
    expect(
      normalizeRendererPersistence({ version: 1, cardDesign: 'invalid', cardReveal: 42 }),
    ).toMatchObject({
      cardReveal: 'click',
    })
  })
})

it('discards retired roll preferences without changing card actions', () => {
  const saved = normalizeRendererPersistence({
    version: 1,
    rollTransition: 'fade',
    wipeSpeed: 2,
    wipeHold: 500,
    cardReveal: 'hover',
  })
  expect(saved.cardReveal).toBe('hover')
  for (const key of ['rollTransition', 'wipeSpeed', 'wipeHold'])
    expect(saved).not.toHaveProperty(key)
})
