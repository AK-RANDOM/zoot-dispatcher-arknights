import { describe, expect, it } from 'vitest'
import { DEFAULT_CONSTRAINTS } from '../squad/constraints'
import { generateSquad } from '../squad/randomizer'
import { dataset, report, seeds, simulationRandom } from '../test-support/benchmark'
import {
  clearGarrisonOperatorConflicts,
  cloneGarrison,
  createGarrison,
  createGarrisonStage,
  getGarrisonOperatorConflicts,
  getGarrisonParticipation,
  reorderGarrisonStages,
  type Garrison,
} from './garrison'

const roster = dataset.operators.filter((op) => op.availableOn.global)
const rules = { ...DEFAULT_CONSTRAINTS, squadSize: 12 }

function dispatch(size: number, stages: number, seed: number) {
  const random = simulationRandom(seed)
  const pool = roster.slice(0, size)
  const doc = createGarrison('Dispatch', 'test')
  doc.duplicateOperatorsAllowed = false
  const assigned = new Set<string>()
  for (let i = 0; i < stages; i++) {
    const stage = createGarrisonStage('Stage ' + i, 'row-' + i)
    // Both a stage restriction and prior assignments can exclude the same operator.
    const available = pool.filter((op, index) => (index + i) % 5 !== 0 && !assigned.has(op.id))
    stage.operatorIds = generateSquad(available, rules, random).map((op) => op.id)
    for (const id of stage.operatorIds) assigned.add(id)
    doc.stages.push(stage)
  }
  return doc
}

function manualEdit(saved: Garrison) {
  const edited = cloneGarrison(saved)
  const [first, second] = edited.stages
  const shared = first.operatorIds[0]
  second.operatorIds.push(shared)
  const moved = reorderGarrisonStages(edited, second.id, first.id, 'before')
  return {
    participant: getGarrisonParticipation(moved)[0],
    conflicts: getGarrisonOperatorConflicts(moved),
    cleared: clearGarrisonOperatorConflicts(moved),
  }
}

describe('Garrison assignments', () => {
  for (const [size, count] of [
    [36, 2],
    [360, 20],
  ] as const) {
    const name = 'Garrison ' + size + ' operators, ' + count + ' stages'
    it(
      name,
      () => {
        const times: number[] = [],
          outcomes: string[][][] = []
        for (const seed of seeds) {
          const start = performance.now()
          const saved = dispatch(size, count, seed)
          const { participant, conflicts, cleared } = manualEdit(saved)
          times.push(performance.now() - start)
          const ids = saved.stages.map((s) => s.operatorIds)
          expect(ids.flat()).toHaveLength(count * 12)
          expect(new Set(ids.flat()).size).toBe(count * 12)
          for (const [i, operators] of ids.entries()) {
            expect(operators).toHaveLength(12)
            const eligible = new Set(
              roster
                .slice(0, size)
                .filter((_, index) => (index + i) % 5 !== 0)
                .map((op) => op.id),
            )
            expect(operators.every((id) => eligible.has(id))).toBe(true)
          }
          expect(dispatch(size, count, seed).stages.map((s) => s.operatorIds)).toEqual(ids)
          const shared = ids[0][0]
          expect(participant).toEqual({ operatorId: shared, stageCount: 2 })
          expect(conflicts).toEqual([
            {
              operatorId: shared,
              stageIds: ['row-1', 'row-0'],
              stageNames: ['Stage 1', 'Stage 0'],
            },
          ])
          expect(cleared.stages[0].operatorIds).toEqual([...ids[1], shared])
          expect(cleared.stages[1].operatorIds).toEqual(ids[0].slice(1))
          expect(getGarrisonOperatorConflicts(cleared)).toEqual([])
          outcomes.push(ids)
        }
        report(name, times, outcomes)
      },
      30000,
    )
  }
})
