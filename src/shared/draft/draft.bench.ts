import { describe, expect, it } from 'vitest'
import { dataset, report, seeds, simulationRandom } from '../test-support/benchmark'
import {
  applyDraftAction,
  evaluateDraftActionPreflight,
  getDraftActionPointDelta,
  getDraftOperatorCostWithConfiguration,
  startDraft,
  type DraftAction,
} from './draft'
import {
  BUILT_IN_DRAFT_RULEBOOKS,
  DEV_STRICT_DRAFT_RULEBOOK,
  serializeDraftRulebook,
} from './draftRulebook'
import { analyzeDraftRulebookImport } from './draftRulebookPortability'
import { resolveDraftRulebookExecution } from './draftRulebookExecution'
import { BUILT_IN_DRAFT_PRICING_PROFILES } from './draftPricingProfile'

// Simulate ownership exclusions before resolving each Rulebook against the global pool.
const owned = dataset.operators.filter((op, index) => op.availableOn.global && index % 4 !== 0)
const ownedIds = new Set(owned.map((op) => op.id))
// Use the same shared-balance valuation for all five modes, including free drafts.
const pricing = resolveDraftRulebookExecution(
  DEV_STRICT_DRAFT_RULEBOOK,
  dataset.operators,
  owned,
  BUILT_IN_DRAFT_PRICING_PROFILES,
).configuration
if (!pricing) throw new Error('Missing shared balance prices')
const premiumIds = new Set(
  owned
    .filter((op) => -getDraftOperatorCostWithConfiguration(op, pricing) >= 40)
    .map((op) => op.id),
)

describe('Draft Rulebook simulations', () => {
  for (const preset of BUILT_IN_DRAFT_RULEBOOKS) {
    const name = preset.identifier.id
    it(
      name,
      () => {
        const imported = analyzeDraftRulebookImport(serializeDraftRulebook(preset), dataset)
        expect(imported.errors).toEqual([])
        if (!imported.compatible || !imported.rulebook)
          throw Error('Incompatible built-in Rulebook')
        const {
          configuration: resolved,
          pool,
          valid,
        } = resolveDraftRulebookExecution(
          imported.rulebook,
          dataset.operators,
          owned,
          BUILT_IN_DRAFT_PRICING_PROFILES,
        )
        if (!valid || !resolved) throw Error('Invalid Rulebook execution')
        const configuration = resolved
        expect(pool.map((op) => op.id)).toEqual(owned.map((op) => op.id))
        function sample(seed: number) {
          const options = { configuration, random: simulationRandom(seed) }
          let state = startDraft(pool, 12, options)
          const rounds: {
            offer: string[]
            action: DraftAction
            points: number
            projected: number
            pity: number
          }[] = []
          for (let step = 0; step < 4 && state.status === 'active'; step++) {
            const offer = state.currentOfferIds
            const actions: DraftAction[] = offer.map((operatorId) => ({ type: 'pick', operatorId }))
            if (step === 0 && options.configuration.actionRules.reroll.enabled)
              actions.unshift({ type: 'reroll' })
            actions.push({ type: 'forfeit' })
            const action = actions.find(
              (candidate) =>
                evaluateDraftActionPreflight(state, pool, candidate, options).available,
            )
            if (!action) throw Error('No legal action in opening rounds')
            const projected = state.points + getDraftActionPointDelta(pool, action, options, state)
            state = applyDraftAction(state, pool, action, options)
            rounds.push({
              offer,
              action,
              points: state.points,
              projected,
              pity: state.pullsSinceSixStar,
            })
          }
          return { rounds, picks: state.draftedOperatorIds }
        }
        const times: number[] = []
        const outcomes: ReturnType<typeof sample>[] = []
        let premium = 0,
          offers = 0
        for (const seed of seeds) {
          const start = performance.now()
          const result = sample(seed)
          times.push(performance.now() - start)
          expect(sample(seed)).toEqual(result)
          expect(result.rounds).toHaveLength(4)
          expect(result.picks).toEqual(
            result.rounds.flatMap(({ action }) =>
              action.type === 'pick' ? [action.operatorId] : [],
            ),
          )
          expect(new Set(result.picks).size).toBe(result.picks.length)
          for (const { offer, points, projected } of result.rounds) {
            expect(offer).toHaveLength(configuration.offerSize)
            expect(new Set(offer).size).toBe(offer.length)
            expect(offer.every((id) => ownedIds.has(id))).toBe(true)
            expect(points).toBe(projected)
            premium += offer.filter((id) => premiumIds.has(id)).length
            offers += offer.length
          }
          outcomes.push(result)
        }
        console.log('DRAFT premium by base price', name, premium, 'of', offers)
        report(name, times, outcomes)
      },
      30000,
    )
  }
})
