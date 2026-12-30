import { type HistoryContext } from '../../../../../shared/history/squadHistory'

import useOverflowScroll from '../../../hooks/useOverflowScroll'

import {
  numericConstraintIsDefault,
  resolveNumericConstraint,
  type NumericConstraint,
  type RandomizerConstraints,
} from '../../../../../shared/squad/constraints'

import { type Operator } from '../../../../../shared/operators/operator'

export const slots = Array.from({ length: 12 }, (_, index) => index + 1)

export const BOUND_WARNING_KEY = 'arknights-randomizer:dismiss-bound-reset-warning'

export const PRESET_WARNING_KEY = 'arknights-randomizer:dismiss-preset-replace-warning'

export interface ChainSession {
  pool: Operator[]
  constraints: RandomizerConstraints
  exhausted: Operator[]
  historyContext: HistoryContext
}

export function numericSummary(
  label: string,
  constraint: NumericConstraint | undefined,
): string | null {
  const resolved = resolveNumericConstraint(constraint)
  if (numericConstraintIsDefault(resolved)) return null
  if (resolved.min === 0 && resolved.max === 0) return `No ${label}`
  if (resolved.min === resolved.max) return `Exactly ${resolved.min} ${label}`
  if (resolved.min > 0 && resolved.max === 12) return `At least ${resolved.min} ${label}`
  if (resolved.min === 0 && resolved.max < 12) return `At most ${resolved.max} ${label}`
  return `${resolved.min}–${resolved.max} ${label}`
}

export function BatchRerollWarning({ reason }: { reason: string }): React.JSX.Element {
  const { viewportRef, textRef } = useOverflowScroll<HTMLSpanElement>(reason)

  return (
    <>
      <span
        className="draft-operator-price draft-operator-price--cost"
        role="img"
        aria-label="Batch reroll blocked"
      >
        <span className="standard-squad-reroll-warning" aria-hidden="true">
          !
        </span>
      </span>
      <span className="standard-squad-reroll-reason" title={reason}>
        <span className="standard-squad-reroll-reason-viewport" ref={viewportRef}>
          <span className="standard-squad-reroll-reason-text" ref={textRef}>
            {reason}
          </span>
        </span>
      </span>
    </>
  )
}
