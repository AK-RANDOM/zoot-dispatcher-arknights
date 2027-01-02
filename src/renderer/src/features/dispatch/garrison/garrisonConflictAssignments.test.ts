import { describe, expect, it } from 'vitest'
import {
  getGarrisonOperatorConflicts,
  type Garrison,
} from '../../../../../shared/garrison/garrison'
import { setConflictAssignments } from './garrisonConflictAssignments'
const original: Garrison = {
  id: 'g',
  name: 'test',
  duplicateOperatorsAllowed: true,
  stages: Array.from({ length: 8 }, (_, i) => ({
    id: String(i),
    name: 'Stage ' + i,
    operatorIds: ['first', 'second', 'only' + i],
  })),
}
describe('Garrison conflict assignments', () => {
  it('keeps a single stage and permits changing the choice', () => {
    const first = setConflictAssignments(original, original, 'first', ['2'])
    expect(first.stages.filter((s) => s.operatorIds.includes('first')).map((s) => s.id)).toEqual([
      '2',
    ])
    expect(getGarrisonOperatorConflicts(first).map((c) => c.operatorId)).toEqual(['second'])
    const next = setConflictAssignments(original, first, 'first', ['7'])
    expect(next.stages[7].operatorIds).toEqual(['first', 'second', 'only7'])
    expect(next.stages[2].operatorIds).toEqual(['second', 'only2'])
    expect(original.stages.every((s) => s.operatorIds.length === 3)).toBe(true)
  })
  it('removes from all eight stages and restores only the targeted operator', () => {
    const removed = setConflictAssignments(original, original, 'first', [])
    expect(removed.stages.every((s) => !s.operatorIds.includes('first'))).toBe(true)
    const pending = setConflictAssignments(original, removed, 'second', ['1'])
    const restored = setConflictAssignments(
      original,
      pending,
      'first',
      original.stages.map((s) => s.id),
    )
    expect(restored.stages[0].operatorIds).toEqual(['first', 'only0'])
    expect(restored.stages[1].operatorIds).toEqual(original.stages[1].operatorIds)
  })
  it('preserves a stage clear and never adds an operator to an unrelated stage', () => {
    const pending = {
      ...original,
      stages: original.stages.map((s) => ({ ...s, operatorIds: [] })),
    }
    const result = setConflictAssignments(original, pending, 'only0', ['0', '1'])
    expect(result.stages[0].operatorIds).toEqual(['only0'])
    expect(result.stages[1].operatorIds).toEqual([])
  })
})
