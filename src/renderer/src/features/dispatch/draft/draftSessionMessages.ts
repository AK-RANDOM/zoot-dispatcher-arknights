import type { DraftState } from '../../../../../shared/draft/draft'

export function draftCompletionMessage(state: DraftState): string {
  const drafted = `${state.draftedOperatorIds.length} ${state.draftedOperatorIds.length === 1 ? 'operator' : 'operators'} drafted.`

  switch (state.completionReason) {
    case 'squad-size-reached':
      return `Draft complete. ${drafted}`
    case 'pool-exhausted':
      return `Draft ended because fewer than ${state.offerSize} eligible undrafted operators remain. ${drafted}`
    case 'round-limit-reached':
      return `Draft ended at the configured round limit. ${drafted}`
    case 'capacity-exhausted':
      return `Draft ended. No open squad slots. ${drafted}`
    case 'no-valid-move':
      return `Draft ended — no valid moves remain. ${drafted}`
    case 'finalized':
      return `Draft finalized. ${drafted}`
    default:
      return `Draft ended. ${drafted}`
  }
}
