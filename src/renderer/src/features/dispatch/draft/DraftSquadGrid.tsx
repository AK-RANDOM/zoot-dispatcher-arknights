import DraftForfeitContent from './DraftForfeitContent'
import RollSlot, { useRollReady } from '../../../components/operators/RollSlot'
import '../../../components/dispatch/SquadResultGrid.css'
import { operatorIndex } from '../../../../../shared/operators/operatorIndex'
import { useState, useRef } from 'react'
import type { DraftState } from '../../../../../shared/draft/draft'
import type { Operator } from '../../../../../shared/operators/operator'
import ClassIcon from '../../../components/common/ClassIcon'
import { FactionIcon } from '../../../components/filters/FilterAssetIcon'
import { useOperatorAppearanceAvatar } from '../../../components/common/operatorAppearance'
import { useImportedArknightsAccount } from '../../../persistence/arknightsAccountState'
import { importedAccountOperatorState } from '../../../../../shared/account/arknightsAccountReconciliation'
import { loadOperatorPreferences } from '../../../persistence/operatorPreferencesStorage'
import OperatorEliteLevel, {
  UnownedOperatorIndicator,
} from '../../../components/operators/OperatorEliteLevel'
import { resolveDraftSquadPresentation } from './draftPresentation'
import './DraftSquadGrid.css'
import useCompactDispatchViewport from '../../../hooks/useCompactDispatchViewport'
import useWrappedOperatorName from '../../../hooks/useWrappedOperatorName'
import MiniOperatorCard from '../../../components/operators/MiniOperatorCard'
import OperatorCard from '../../../components/operators/OperatorCard'
import { useCardDesign } from '../../../persistence/cardDesignPreferences'
import LockedOperatorCard from '../../../components/operators/LockedOperatorCard'

const openSlotIconUrl = new URL('../../../assets/draft/open-slot-icon.png', import.meta.url).href
const lockedSlotIconUrl = new URL('../../../assets/draft/locked-slot-icon.png', import.meta.url)
  .href

interface DraftSquadGridProps {
  state: DraftState
  operators: readonly Operator[]
}

export function DraftEmptySlotFrame({
  slotNumber,
  variant,
  label,
  compact = true,
  overlay,
}: {
  slotNumber: number
  variant: 'valid' | 'invalid' | 'locked'
  label?: string
  compact?: boolean
  overlay?: React.ReactNode
}): React.JSX.Element {
  const title = variant === 'valid' ? 'Open' : variant === 'locked' ? 'Locked' : 'Unavailable'
  const iconUrl = variant === 'valid' ? openSlotIconUrl : lockedSlotIconUrl
  const design = useCardDesign()

  if (design === 'locked')
    return (
      <LockedOperatorCard
        compact={compact}
        overlay={overlay}
        label={label ?? title}
        specialArtwork={
          <>
            <img src={iconUrl} alt="" />
            <span className="locked-card-slot-number">{slotNumber}</span>
          </>
        }
        info={
          variant === 'valid' || variant === 'locked' ? (
            <span className="locked-card-placeholder" aria-hidden="true">
              ZOOT
            </span>
          ) : (
            <span>Capacity</span>
          )
        }
      />
    )

  return (
    <div
      className={`draft-squad-slot__frame draft-squad-slot__frame--${variant}`}
      data-card-style="framed"
    >
      <span className="draft-squad-slot__number">{slotNumber}</span>
      <img className="draft-squad-slot__icon" src={iconUrl} alt="" aria-hidden="true" />
      <strong>{label ?? title}</strong>
    </div>
  )
}

export function DraftRosterAvatar({
  operator,
  mini = false,
}: {
  operator: Operator
  mini?: boolean
}): React.JSX.Element {
  const design = useCardDesign()
  const { imageUrl, loading } = useOperatorAppearanceAvatar(
    operator,
    undefined,
    design !== 'locked',
  )
  const [settled, setSettled] = useState<string | null>(null)
  useRollReady(design !== 'locked' && !loading && (!imageUrl || settled === imageUrl))
  const avatar = imageUrl ? (
    <img
      src={imageUrl}
      alt=""
      draggable={false}
      onLoad={() => setSettled(imageUrl)}
      onError={() => setSettled(imageUrl)}
    />
  ) : null
  const compact = useCompactDispatchViewport() || mini
  const viewportRef = useRef<HTMLSpanElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  useWrappedOperatorName(viewportRef, textRef, operator.name, !compact)
  const importedAccount = useImportedArknightsAccount() ?? null
  const showProgression =
    loadOperatorPreferences().showAccountProgression && importedAccount !== null
  const progression = showProgression
    ? importedAccountOperatorState(importedAccount, operator.id)
    : null

  if (design === 'locked')
    return (
      <OperatorCard
        forceCompact
        operator={operator}
        replayOnRandomize={false}
        showLoadout={false}
      />
    )
  return (
    <div
      className={`draft-squad-avatar${compact ? ' mini-operator-card-host' : ''}`}
      data-rarity={operator.rarity}
      data-card-style="framed"
      title={operator.name}
      aria-label={operator.name}
    >
      {compact ? (
        <MiniOperatorCard
          operator={operator}
          artwork={avatar ?? <span aria-hidden="true">{operator.name.slice(0, 1)}</span>}
        />
      ) : (
        <>
          {operator.faction.main && (
            <FactionIcon id={operator.faction.main} className="draft-squad-avatar__faction-logo" />
          )}
          {avatar ?? (
            <span className="draft-squad-avatar__fallback" aria-hidden="true">
              {operator.name.slice(0, 1)}
            </span>
          )}
          <span className="draft-squad-avatar__identity">
            <ClassIcon
              operatorClass={operator.class}
              variant={compact ? 'simple' : 'regular'}
              className="draft-squad-avatar__class-icon"
            />
            <span ref={viewportRef} className="draft-squad-avatar__name">
              <span ref={textRef} className="draft-squad-avatar__name-text">
                {operator.name}
              </span>
            </span>
          </span>
        </>
      )}
      {showProgression && (
        <span className="draft-squad-avatar__progression">
          {progression ? (
            <OperatorEliteLevel elite={progression.elite} level={progression.level} />
          ) : (
            <UnownedOperatorIndicator iconOnly />
          )}
        </span>
      )}
    </div>
  )
}

export default function DraftSquadGrid({
  state,
  operators,
}: DraftSquadGridProps): React.JSX.Element {
  const operatorById = operatorIndex(operators).byId
  const squad = resolveDraftSquadPresentation(state)
  const finalized = state.status === 'complete'

  return (
    <section
      className="draft-selected-squad"
      aria-label={finalized ? 'Finalized Draft' : 'Current Draft'}
    >
      {!finalized && (
        <div className="draft-roster-heading">
          <strong id="draft-selected-squad-heading">Current Draft</strong>
        </div>
      )}

      <div className="draft-squad-layout">
        <div className="draft-squad-grid" aria-label="Selected squad slots">
          {squad.slots.map((slot) => {
            const operator = slot.operatorId ? (operatorById.get(slot.operatorId) ?? null) : null
            const forfeited = slot.state === 'invalid' && slot.slotNumber <= state.targetSize
            return (
              <div
                className={`draft-squad-slot draft-squad-slot--${slot.state}`}
                key={slot.slotNumber}
                aria-label={`Squad slot ${slot.slotNumber}: ${
                  operator
                    ? operator.name
                    : forfeited
                      ? 'forfeited'
                      : slot.state === 'valid'
                        ? 'open'
                        : 'unavailable'
                }`}
              >
                <RollSlot roll={operator?.id ?? (forfeited ? 'forfeited' : undefined)}>
                  {operator ? (
                    <DraftRosterAvatar operator={operator} mini />
                  ) : forfeited ? (
                    <div className="draft-forfeit-surface" inert>
                      <DraftForfeitContent
                        forfeited
                        artwork={
                          <img
                            className="draft-action-artwork"
                            src={lockedSlotIconUrl}
                            alt=""
                            draggable={false}
                          />
                        }
                      />
                    </div>
                  ) : finalized ? (
                    <div className="squad-result-empty" />
                  ) : (
                    <DraftEmptySlotFrame slotNumber={slot.slotNumber} variant={slot.state} />
                  )}
                </RollSlot>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
