import DraftForfeitContent from './DraftForfeitContent'
import DraftEmptyOffer from './DraftEmptyOffer'
import RollSlot, { useRollReady } from '../../../components/operators/RollSlot'
import { operatorIndex } from '../../../../../shared/operators/operatorIndex'
import type { CSSProperties } from 'react'
import type {
  DraftAction,
  DraftState,
  ResolvedDraftConfiguration,
} from '../../../../../shared/draft/draft'
import type { Operator } from '../../../../../shared/operators/operator'
import DraftOperatorCard from './DraftOperatorCard'
import {
  draftRerollLabel,
  resolveDraftActionPresentation,
  resolveDraftHoldPresentation,
  resolveDraftOperatorPresentation,
  type DraftActionPresentation,
  draftPointDeltaLabel,
} from './draftPresentation'
import './DraftDecisionPlane.css'

const holdIconUrl = new URL('../../../assets/draft/hold-icon.png', import.meta.url).href
const forfeitIconUrl = new URL('../../../assets/draft/forfeit-icon.png', import.meta.url).href

interface DraftDecisionPlaneProps {
  state: DraftState
  operators: readonly Operator[]
  configuration: ResolvedDraftConfiguration
  onPick: (operatorId: string) => void
  onAction: (action: DraftAction) => void
}

function DraftActionArtwork({ variant }: { variant: 'hold' | 'forfeit' }): React.JSX.Element {
  useRollReady(true)
  return (
    <img
      className="draft-action-artwork"
      src={variant === 'hold' ? holdIconUrl : forfeitIconUrl}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  )
}

function ForfeitSurface({
  presentation,
  onForfeit,
}: {
  presentation: DraftActionPresentation
  onForfeit: () => void
}): React.JSX.Element {
  const label = `Forfeit, ${draftPointDeltaLabel(presentation.economy.pointDelta)}`
  return (
    <button
      type="button"
      className="draft-forfeit-surface"
      aria-label={label}
      disabled={!presentation.available}
      title={presentation.blockReasonLabel ? `${label}. ${presentation.blockReasonLabel}` : label}
      onClick={onForfeit}
    >
      <DraftForfeitContent
        artwork={<DraftActionArtwork variant="forfeit" />}
        economy={presentation.economy}
      />
    </button>
  )
}

export default function DraftDecisionPlane({
  state,
  operators,
  configuration,
  onPick,
  onAction,
}: DraftDecisionPlaneProps): React.JSX.Element {
  const operatorById = operatorIndex(operators).byId
  const offeredOperators = state.currentOfferIds
    .map((id) => operatorById.get(id))
    .filter((operator): operator is Operator => operator !== undefined)
  const heldOperator = state.heldOperatorId
    ? (operatorById.get(state.heldOperatorId) ?? null)
    : null
  const reroll =
    configuration.actionRules.reroll.charges > 0
      ? resolveDraftActionPresentation(state, operators, { type: 'reroll' }, configuration)
      : null
  const forfeit = configuration.actionRules.forfeit.enabled
    ? resolveDraftActionPresentation(state, operators, { type: 'forfeit' }, configuration)
    : null
  const releaseHold = heldOperator
    ? resolveDraftActionPresentation(state, operators, { type: 'release-hold' }, configuration)
    : null
  const holdPresentation = resolveDraftHoldPresentation(state, configuration)
  const rerollLabel = reroll ? draftRerollLabel(state) : null
  const sideCardCount = (configuration.actionRules.hold.enabled ? 1 : 0) + (forfeit ? 1 : 0)
  const offerCardCount = Math.max(1, offeredOperators.length)
  const stripCardCount = offerCardCount + sideCardCount
  const planeStyle = {
    '--draft-strip-count': stripCardCount,
    '--draft-hold-gap': configuration.actionRules.hold.enabled ? '16px' : 'var(--draft-card-gap)',
  } as CSSProperties
  const offersGroupStyle = {
    '--draft-group-count': offerCardCount,
  } as CSSProperties
  const sideRailStyle = {
    '--draft-group-count': sideCardCount,
  } as CSSProperties

  return (
    <div className="draft-decision-plane" style={planeStyle} aria-label="Current Draft decision">
      <section
        className="draft-decision-group draft-decision-group--offers"
        aria-label="Current offer"
        style={offersGroupStyle}
      >
        <div className="draft-decision-offer-grid">
          {offeredOperators.map((operator, index) => {
            const presentation = resolveDraftOperatorPresentation(
              state,
              operators,
              operator,
              configuration,
            )
            const holdAction = presentation.hold?.action
            return (
              <RollSlot
                key={index}
                initialContent={state.roundNumber === 1 ? <DraftEmptyOffer /> : null}
                roll={`${state.roundNumber}:${state.rerollsRemaining}:${operator.id}`}
              >
                <DraftOperatorCard
                  operator={operator}
                  presentation={presentation}
                  onPick={() => onPick(operator.id)}
                  onHold={holdAction ? () => onAction(holdAction) : undefined}
                />
              </RollSlot>
            )
          })}
        </div>
        {reroll && rerollLabel && (
          <div className="draft-decision-control draft-decision-control--offers">
            <button
              type="button"
              className="secondary-button draft-decision-action"
              disabled={!reroll.available}
              title={reroll.blockReasonLabel ?? undefined}
              onClick={() => onAction(reroll.action)}
            >
              <strong>{rerollLabel.title}</strong>
              {rerollLabel.detail && <span>{rerollLabel.detail}</span>}
            </button>
          </div>
        )}
      </section>
      {(configuration.actionRules.hold.enabled || forfeit) && (
        <div className="draft-decision-side-rail" style={sideRailStyle}>
          {configuration.actionRules.hold.enabled && (
            <section
              className="draft-decision-group draft-decision-group--held"
              aria-label="Held operator"
            >
              <RollSlot roll={heldOperator?.id ?? 'vacant'}>
                {heldOperator ? (
                  <DraftOperatorCard
                    operator={heldOperator}
                    presentation={resolveDraftOperatorPresentation(
                      state,
                      operators,
                      heldOperator,
                      configuration,
                    )}
                    currentUpkeep={holdPresentation?.currentUpkeep ?? null}
                    showHold={false}
                    onPick={() => onAction({ type: 'pick', operatorId: heldOperator.id })}
                    releasePresentation={releaseHold}
                    onRelease={releaseHold ? () => onAction(releaseHold.action) : undefined}
                  />
                ) : (
                  <div
                    className="draft-hold-surface draft-hold-surface--empty"
                    aria-label="Hold: empty"
                  >
                    <DraftActionArtwork variant="hold" />
                    <span className="draft-hold-surface__body">
                      <strong>Hold</strong>
                      <span className="locked-card-placeholder" aria-hidden="true">
                        ZOOT
                      </span>
                    </span>
                  </div>
                )}
              </RollSlot>
            </section>
          )}
          {forfeit && (
            <section
              className="draft-decision-group draft-decision-group--forfeit"
              aria-label="Forfeit"
            >
              <ForfeitSurface presentation={forfeit} onForfeit={() => onAction(forfeit.action)} />
            </section>
          )}
        </div>
      )}
    </div>
  )
}
