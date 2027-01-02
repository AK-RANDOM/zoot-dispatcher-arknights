import type { DraftState } from './types'
type DraftSlots = Pick<DraftState, 'targetSize' | 'forfeitedCapacityCount'>
export function currentDraftOwnershipCapacity(state: DraftSlots): number {
  return Math.max(0, state.targetSize - state.forfeitedCapacityCount)
}
export function remainingDraftSlots(
  state: DraftSlots & Pick<DraftState, 'draftedOperatorIds'>,
): number {
  return Math.max(0, currentDraftOwnershipCapacity(state) - state.draftedOperatorIds.length)
}
