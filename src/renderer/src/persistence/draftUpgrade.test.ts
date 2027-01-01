import { expect, it } from 'vitest'
import {
  books1100,
  economyBooks1101,
  profiles1100,
} from '../../../shared/test-support/releasedDraft'
import { BUILT_IN_DRAFT_RULEBOOKS } from '../../../shared/draft/draftRulebook'
import { resolveDraftRulebookExecution } from '../../../shared/draft/draftRulebookExecution'
import { startDraft, applyDraftAction } from '../../../shared/draft/draft'
import { DraftSquadHistoryRecorder } from '../features/dispatch/draft/draftSquadHistory'
import {
  HistoryTestStorage,
  historyTestSetup,
  historyTestPool as pool,
} from '../test-support/squadHistoryFixtures'
import {
  RENDERER_PERSISTENCE_KEY,
  loadRendererPersistence,
  updateRendererPersistence,
} from './rendererPersistence'
import { LEGACY_SELECTED_RULEBOOK_KEY } from './rendererPersistenceMigration'

it('rejects old rulebooks at execution without replacing their prices', () => {
  for (const book of [...books1100, ...economyBooks1101]) {
    const result = resolveDraftRulebookExecution(JSON.parse(JSON.stringify(book)), pool, pool)
    expect(result.configuration).toBeNull()
    expect(result.validation.errors.join(' ')).toContain('schemaVersion')
  }
})
it.each(books1100.slice(2))(
  'upgrades $identifier.id from both storage layouts without changing custom IDs',
  (book) => {
    const storage = new HistoryTestStorage()
    const id = book.identifier.id
    storage.setItem(LEGACY_SELECTED_RULEBOOK_KEY, id)
    const state = loadRendererPersistence(storage)
    expect(state.selectedDraftRulebookId).toBe(id + ':1.10.1')
    const custom = {
      ...profiles1100[0],
      id: 'local:discount',
      operatorCosts: { char_103_angel: -9 },
    }
    const document = {
      ...book,
      identifier: { ...book.identifier, id: 'local:' + id },
      generalRules: { ...book.generalRules, pricingProfileId: custom.id },
    }
    const library = [{ document, origin: 'local', editor: { lastEditedAt: null } }]
    storage.setItem(
      RENDERER_PERSISTENCE_KEY,
      JSON.stringify({
        ...state,
        selectedDraftRulebookId: id,
        pricingProfiles: [custom],
        rulebookLibrary: library,
      }),
    )
    const next = updateRendererPersistence((s) => ({ ...s, theme: 'stronghold' }), storage)
    expect(next.selectedDraftRulebookId).toBe(id + ':1.10.1')
    expect(next.rulebookLibrary).toEqual(library)
    expect(next.pricingProfiles).toEqual([custom])
    const saved = JSON.parse(storage.getItem(RENDERER_PERSISTENCE_KEY)!)
    expect(saved.selectedDraftRulebookId).toBe(id + ':1.10.1')
    storage.setItem(
      RENDERER_PERSISTENCE_KEY,
      JSON.stringify({ ...saved, selectedDraftRulebookId: document.identifier.id }),
    )
    expect(loadRendererPersistence(storage).selectedDraftRulebookId).toBe(document.identifier.id)
  },
)

it.each(BUILT_IN_DRAFT_RULEBOOKS)('retains $identifier.id history on reload', (rulebook) => {
  const storage = new HistoryTestStorage()
  const initial = loadRendererPersistence(storage)
  const configuration = resolveDraftRulebookExecution(rulebook, pool, pool).configuration!
  const options = { configuration, random: () => 0 }
  const recorder = new DraftSquadHistoryRecorder((entry) =>
    initial.squadHistory.entries.push(entry),
  )
  recorder.begin({ ...historyTestSetup(), rulebook }, pool, configuration)
  let s = startDraft(pool, 1, options)
  s = applyDraftAction(s, pool, { type: 'pick', operatorId: s.currentOfferIds[0] }, options)
  recorder.complete(s)
  expect(initial.squadHistory.entries).toHaveLength(1)
  storage.setItem(RENDERER_PERSISTENCE_KEY, JSON.stringify(initial))
  const restored = loadRendererPersistence(storage)
  expect(restored.squadHistory.entries).toHaveLength(1)
  expect(restored.squadHistory).toEqual(initial.squadHistory)

  for (const bad of [undefined, -1, 1.5, '1', null]) {
    const damaged = JSON.parse(JSON.stringify(initial))
    damaged.squadHistory.entries[0].configuration.actionRules.reroll.charges = bad
    storage.setItem(RENDERER_PERSISTENCE_KEY, JSON.stringify(damaged))
    expect(loadRendererPersistence(storage).squadHistory.entries).toEqual([])
  }
})
