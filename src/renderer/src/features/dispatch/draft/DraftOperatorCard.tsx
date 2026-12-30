import type { Operator } from '../../../../../shared/operators/operator'
import OperatorCard from '../../../components/operators/OperatorCard'
import DraftCostButton from './DraftCostButton'
import type { LiveDraftCost } from './draftInteractionPresentation'
import type {
  DraftActionPresentation,
  DraftEconomyValuePresentation,
  DraftOperatorPresentation,
} from './draftPresentation'

interface DraftOperatorCardProps {
  operator: Operator
  presentation: DraftOperatorPresentation
  interactionDetails?: LiveDraftCost
  currentUpkeep?: DraftEconomyValuePresentation | null
  showHold?: boolean
  onPick: () => void
  onHold?: () => void
  releasePresentation?: DraftActionPresentation | null
  onRelease?: () => void
}

function priceLabel(presentation: DraftOperatorPresentation): string | null {
  if (!presentation.price) return null
  switch (presentation.price.tone) {
    case 'rebate':
      return `${presentation.price.amount} point rebate`
    case 'neutral':
      return '0 point cost'
    case 'cost':
      return `${presentation.price.amount} point cost`
  }
}

function upkeepLabel(upkeep: DraftEconomyValuePresentation): string {
  if (upkeep.tone === 'rebate') return `${upkeep.amount} point Hold upkeep rebate`
  if (upkeep.tone === 'neutral') return 'No Hold upkeep this round'
  return `${upkeep.amount} point Hold upkeep this round`
}

export default function DraftOperatorCard({
  operator,
  presentation,
  interactionDetails,
  currentUpkeep = null,
  showHold = true,
  onPick,
  onHold,
  releasePresentation = null,
  onRelease,
}: DraftOperatorCardProps): React.JSX.Element {
  const priceAriaLabel = priceLabel(presentation)
  const amount = presentation.price?.amount ?? 0

  return (
    <OperatorCard
      responsiveCompact
      operator={operator}
      variant="draft-compact"
      topRightAdornment={
        presentation.price || currentUpkeep ? (
          <span
            className="draft-operator-economy-cluster"
            data-price-size={amount >= 100_000 ? 'long' : amount >= 1_000 ? 'medium' : undefined}
          >
            {currentUpkeep && (
              <span
                className={`draft-hold-upkeep draft-hold-upkeep--${currentUpkeep.tone}`}
                aria-label={upkeepLabel(currentUpkeep)}
                title={upkeepLabel(currentUpkeep)}
              >
                <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 16 16" fill="#ffda44">
                  <path
                    d="M2 1h12v2h-1v1c0 2-1.5 3-3 4 1.5 1 3 2 3 4v1h1v2H2v-2h1v-1c0-2 1.5-3 3-4-1.5-1-3-2-3-4V3H2zm3 2v1q0 .5.4 1h5.2q.4-.5.4-1V3zm0 10 3-2 3 2v-1c0-1-1.5-2-3-3-1.5 1-3 2-3 3z"
                    fillRule="evenodd"
                  />
                </svg>
                {currentUpkeep.amount}
              </span>
            )}
            {presentation.price && interactionDetails ? (
              <DraftCostButton
                name={operator.name}
                details={interactionDetails}
                price={presentation.price}
              />
            ) : (
              presentation.price && (
                <span
                  className={`draft-operator-price draft-operator-price--${presentation.price.tone}`}
                  aria-label={priceAriaLabel ?? undefined}
                  title={priceAriaLabel ?? undefined}
                >
                  {presentation.price.amount}
                </span>
              )
            )}
          </span>
        ) : undefined
      }
      overlay={
        <div className="draft-operator-actions" aria-label={`Draft actions for ${operator.name}`}>
          <button
            type="button"
            className="draft-operator-action draft-operator-action--pick"
            disabled={!presentation.pick.available}
            title={presentation.pick.blockReasonLabel ?? undefined}
            onClick={onPick}
          >
            Pick
          </button>
          {showHold && presentation.hold && onHold && (
            <button
              type="button"
              className={`draft-operator-action draft-operator-action--hold draft-operator-action--hold-${presentation.hold.economy.tone}`}
              disabled={!presentation.hold.available}
              title={presentation.hold.blockReasonLabel ?? undefined}
              onClick={onHold}
            >
              {presentation.hold.economy.pointDelta === 0
                ? 'Hold'
                : `Hold (${presentation.hold.economy.amount})`}
            </button>
          )}
          {releasePresentation && onRelease && (
            <button
              type="button"
              className="draft-operator-action draft-operator-action--release"
              disabled={!releasePresentation.available}
              title={releasePresentation.blockReasonLabel ?? undefined}
              onClick={onRelease}
            >
              Release
            </button>
          )}
        </div>
      }
    />
  )
}
