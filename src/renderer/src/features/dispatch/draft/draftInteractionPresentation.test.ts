import { describe, it, expect } from 'vitest'
import { draftCostChange } from './draftInteractionPresentation'

describe('Draft cost direction in spending points', () => {
  it.each([
    [-45, -37, -8],
    [-40, -43, 3],
    [-7, -7, 0],
    [0, 3, -3],
    [4, 2, 2],
    [-1, 1, -2],
  ])(
    'converts balance deltas %i to %i into a cost change of %i',
    (baselineCost, currentCost, expected) => {
      expect(draftCostChange({ baselineCost, currentCost })).toBe(expected)
    },
  )
})
