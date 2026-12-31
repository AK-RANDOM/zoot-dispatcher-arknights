import { describe, expect, it } from 'vitest'
import { dataset, report, seededRandom, seeds, simulationRandom } from '../test-support/benchmark'
import {
  generateISOpening,
  IS_OPENING_STRATEGIES,
  isOpeningDifficultyLevels,
  isOpeningSelectionCosts,
  isOpeningThemesForRegion,
  randomizeISOpening,
  isOpeningConflicts,
} from './isStarter'
import { matchesISVoucher } from './isStarterTemporaryOperators'

describe('IS Starter simulations', () => {
  for (const { id: strategy } of IS_OPENING_STRATEGIES) {
    it(
      strategy,
      () => {
        const times: number[] = []
        const outcomes: unknown[] = []
        for (const seed of seeds) {
          const region = seed % 2 === 0 ? 'global' : 'cn'
          const themes = isOpeningThemesForRegion(region)
          const index = Math.floor((seed - 1) / 2)
          const theme = themes[index % themes.length]
          const levels = isOpeningDifficultyLevels(theme.id)
          const difficultyLevel = levels[Math.floor(index / themes.length) % levels.length]
          const operators = dataset.operators.filter((op) => op.availableOn[region])
          const options = {
            themeId: theme.id,
            operators,
            region,
            strategy,
            difficultyLevel,
            startingHope: 8,
            alterExclusivity: true,
          } as const
          function sample() {
            const random = simulationRandom(seed)
            return randomizeISOpening({ ...options, random })
          }
          const start = performance.now()
          const draw = sample()
          times.push(performance.now() - start)
          const { result, squadId, voucherSetId } = draw
          const squad = theme.squads.find((s) => s.id === squadId)!
          const ids = result.operators.map((op) => op.id)
          expect(sample()).toEqual(draw)
          expect(result.operators).toHaveLength(3)
          expect(result.hopeCosts).toEqual(
            isOpeningSelectionCosts(result.operators, theme, squad, voucherSetId, difficultyLevel),
          )
          expect(result.totalHopeCost).toBe(result.hopeCosts.reduce((a, b) => a + b, 0))
          expect(result.availableHope).toBe(options.startingHope + squad.hopeBonus)
          expect(result.totalHopeCost).toBeLessThanOrEqual(result.availableHope)
          result.operators.forEach((op, i) => {
            expect(matchesISVoucher(op, result.classes[i])).toBe(true)
            expect(isOpeningConflicts(op, result.operators.slice(0, i), true)).toBe(false)
          })
          const locked = generateISOpening({
            ...options,
            squad,
            voucherSetId,
            fixedOperatorIds: [ids[0], ids[1]],
            random: seededRandom(seed),
          })
          expect(locked.operators.slice(0, 2).map((op) => op.id)).toEqual(ids.slice(0, 2))
          expect(locked.totalHopeCost).toBeLessThanOrEqual(locked.availableHope)
          outcomes.push([
            region,
            theme.id,
            difficultyLevel,
            squadId,
            voucherSetId,
            ids,
            result.hopeCosts,
            locked.operators[2].id,
          ])
        }
        report('IS ' + strategy, times, outcomes)
      },
      30000,
    )
  }
})
