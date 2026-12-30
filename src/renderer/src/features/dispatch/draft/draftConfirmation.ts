import type { DraftAction } from '../../../../../shared/draft/draft'
import { draftPointDeltaLabel } from './draftPresentation'

export type DraftConfirmationIntent =
  | {
      type: 'draft-action'
      action: DraftAction
      operatorName?: string
      pointDelta?: number
      capacityEnabled?: boolean
      terminalAfterAction?: boolean
    }
  | { type: 'new-draft' }
  | { type: 'finalize-draft' }

export interface DraftConfirmationCopy {
  title: string
  body: string
  confirmLabel: string
  suppressionLabel: string
}

export function draftConfirmationCopy(intent: DraftConfirmationIntent): DraftConfirmationCopy {
  if (intent.type === 'new-draft') {
    return {
      title: 'Start a new Draft?',
      body: 'The current Draft will be replaced with a fresh first offer.',
      confirmLabel: 'New Draft',
      suppressionLabel: 'Skip Draft confirmations in the new Draft',
    }
  }

  if (intent.type === 'finalize-draft') {
    return {
      title: 'Finalize this Draft?',
      body: 'End the Draft and keep the current squad as your final result.',
      confirmLabel: 'Finalize',
      suppressionLabel: 'Skip remaining confirmations for this Draft',
    }
  }

  const operatorName = intent.operatorName ?? 'this operator'
  const points = intent.pointDelta == null ? '' : `${draftPointDeltaLabel(intent.pointDelta)}.`
  const forfeit =
    intent.capacityEnabled === false
      ? 'End the round without picking an operator.'
      : 'You’ll lose one open squad slot for the rest of this Draft.'
  if (intent.terminalAfterAction) {
    const actionLabel =
      intent.action.type === 'pick'
        ? `Pick ${operatorName}`
        : intent.action.type === 'hold'
          ? `Hold ${operatorName}`
          : intent.action.type === 'forfeit'
            ? 'Forfeit'
            : intent.action.type === 'reroll'
              ? 'Reroll'
              : intent.action.type === 'release-hold'
                ? 'Release Hold'
                : 'Expand capacity'
    return {
      title: `${actionLabel} and end the Draft?`,
      body: [
        intent.action.type === 'forfeit' ? forfeit : '',
        points,
        'The Draft will end immediately because no valid moves will remain.',
      ]
        .filter(Boolean)
        .join(' '),
      confirmLabel:
        intent.action.type === 'release-hold'
          ? 'Release'
          : intent.action.type === 'slot-expansion'
            ? 'Expand'
            : intent.action.type === 'pick'
              ? 'Pick'
              : intent.action.type === 'hold'
                ? 'Hold'
                : intent.action.type === 'forfeit'
                  ? 'Forfeit'
                  : 'Reroll',
      suppressionLabel: 'Terminal-action warnings cannot be disabled for this Draft',
    }
  }

  switch (intent.action.type) {
    case 'pick':
      return {
        title: `Pick ${operatorName}?`,
        body: 'This ends the current round and permanently adds the operator to your selected squad.',
        confirmLabel: 'Pick',
        suppressionLabel: 'Skip remaining confirmations for this Draft',
      }
    case 'hold':
      return {
        title: `Hold ${operatorName}?`,
        body: 'This ends the current round and places the operator in Hold.',
        confirmLabel: 'Hold',
        suppressionLabel: 'Skip remaining confirmations for this Draft',
      }
    case 'forfeit':
      return {
        title: 'Forfeit this round?',
        body: `${forfeit} ${points}`.trim(),
        confirmLabel: 'Forfeit',
        suppressionLabel: 'Skip remaining confirmations for this Draft',
      }
    case 'reroll':
      return {
        title: 'Reroll this offer?',
        body: 'This replaces the current offer without ending the round.',
        confirmLabel: 'Reroll',
        suppressionLabel: 'Skip remaining confirmations for this Draft',
      }
    case 'release-hold':
      return {
        title: 'Release the Held operator?',
        body: 'This clears Hold without ending the round. The current offer is unchanged.',
        confirmLabel: 'Release',
        suppressionLabel: 'Skip remaining confirmations for this Draft',
      }
    case 'slot-expansion':
      return {
        title: 'Expand permanent capacity?',
        body: `Unlock one permanent slot without ending the round. ${points}`.trim(),
        confirmLabel: 'Expand',
        suppressionLabel: 'Skip remaining confirmations for this Draft',
      }
  }
}
