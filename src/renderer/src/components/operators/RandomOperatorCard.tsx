import useTouchCardActions from '../../hooks/useTouchCardActions'
import type { CSSProperties, ReactNode } from 'react'
import type { OperatorRarity } from '../../../../shared/operators/operator'
import type { SlotConstraint } from '../../../../shared/squad/constraints'
import './RandomOperatorCard.css'
import { slotConstraintGradient } from '../constraints/SlotConstraintFrame'
import useOverflowScroll from '../../hooks/useOverflowScroll'
import useCompactDispatchViewport from '../../hooks/useCompactDispatchViewport'
import { useCardDesign } from '../../persistence/cardDesignPreferences'
import LockedOperatorCard from './LockedOperatorCard'

const openIcon = new URL('../../assets/draft/open-slot-icon.png', import.meta.url).href

function constrainedCardStyle(rarities: readonly OperatorRarity[]): CSSProperties {
  return {
    '--slot-rarity-strip': slotConstraintGradient(rarities, 270),
  } as CSSProperties
}

function RandomOperatorCardContent(): React.JSX.Element {
  const compact = useCompactDispatchViewport()
  const label = compact ? 'Random Op.' : 'Random Operator'
  const { viewportRef, textRef } = useOverflowScroll<HTMLDivElement>(label)
  return (
    <>
      <div className="random-operator-card__art" aria-hidden="true" />
      <div className="operator-card__caption random-operator-card__caption">
        <div ref={viewportRef} className="operator-card__name-viewport">
          <strong>
            <span ref={textRef} className="operator-card__name-text">
              {label}
            </span>
          </strong>
        </div>
      </div>
    </>
  )
}

export default function RandomOperatorCard({
  indicator,
  slot,
  constraint,
  constrained,
  onModify,
  onReset,
}: {
  indicator?: ReactNode
  slot: number
  constraint: SlotConstraint
  constrained: boolean
  onModify: () => void
  onReset: () => void
}): React.JSX.Element {
  const { ref: cardRef, handlers: touchActions } = useTouchCardActions<HTMLDivElement>()
  const design = useCardDesign()
  const compact = useCompactDispatchViewport()

  if (design === 'locked')
    return (
      <div
        className="standard-random-slot slot-locked-card has-class-indicator"
        style={constraint.rarities.length ? constrainedCardStyle(constraint.rarities) : undefined}
      >
        <LockedOperatorCard
          compact={compact}
          label={compact ? 'Random Op.' : 'Random Operator'}
          specialArtwork={
            <>
              <img src={openIcon} alt="" />
              <span className="locked-card-slot-number">{slot}</span>
            </>
          }
          info={
            <span className="locked-card-placeholder" aria-hidden="true">
              ZOOT
            </span>
          }
          overlay={
            <div className="draft-operator-actions">
              <button type="button" onClick={onModify} aria-label={`Modify squad slot ${slot}`}>
                Modify
              </button>
              {constrained && (
                <button type="button" onClick={onReset}>
                  Reset
                </button>
              )}
            </div>
          }
        />
        {indicator}
      </div>
    )

  return (
    <div
      ref={cardRef}
      className={`slot-config-card standard-slot-action-card random-operator-card${constrained ? ' is-constrained' : ''}`}
      style={constrained ? constrainedCardStyle(constraint.rarities) : undefined}
      aria-label={`Squad slot ${slot} constraint`}
      {...touchActions}
    >
      <span className="slot-config-number">{slot}</span>
      <RandomOperatorCardContent />
      <div className="standard-slot-actions-overlay" aria-label={`Actions for squad slot ${slot}`}>
        <div className="draft-operator-actions">
          <button
            type="button"
            className="draft-operator-action draft-operator-action--pick"
            aria-label={`Modify squad slot ${slot}`}
            onClick={onModify}
          >
            Modify
          </button>
          {constrained && (
            <button
              type="button"
              className="draft-operator-action draft-operator-action--hold-cost"
              onClick={onReset}
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
