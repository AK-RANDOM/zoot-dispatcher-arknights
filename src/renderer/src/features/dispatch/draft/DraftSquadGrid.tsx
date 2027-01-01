import { operatorIndex } from '../../../../../shared/operators/operatorIndex'
import { useRef } from 'react'
import type { DraftState } from '../../../../../shared/draft/draft'
import type { Operator } from '../../../../../shared/operators/operator'
import ClassIcon from '../../../components/common/ClassIcon'
import { FactionIcon } from '../../../components/filters/FilterAssetIcon'
import SquadResultGrid from '../../../components/dispatch/SquadResultGrid'
import type { SquadShareResult } from '../../../components/sharing/squadShare'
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

const openSlotIconUrl = new URL('../../../assets/draft/open-slot-icon.png', import.meta.url).href
const lockedSlotIconUrl = new URL('../../../assets/draft/locked-slot-icon.png', import.meta.url)
  .href

interface DraftSquadGridProps {
  state: DraftState
  completedAt?: Date | null
  operators: readonly Operator[]
}

export function DraftEmptySlotFrame({
  slotNumber,
  variant,
  label,
}: {
  slotNumber: number
  variant: 'valid' | 'invalid' | 'locked'
  label?: string
}): React.JSX.Element {
  const title = variant === 'valid' ? 'Open' : variant === 'locked' ? 'Locked' : 'Unavailable'
  const iconUrl = variant === 'valid' ? openSlotIconUrl : lockedSlotIconUrl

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
  const { imageUrl } = useOperatorAppearanceAvatar(operator)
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
          artwork={
            imageUrl ? (
              <img src={imageUrl} alt="" draggable={false} />
            ) : (
              <span aria-hidden="true">{operator.name.slice(0, 1)}</span>
            )
          }
        />
      ) : (
        <>
          {operator.faction.main && (
            <FactionIcon id={operator.faction.main} className="draft-squad-avatar__faction-logo" />
          )}
          {imageUrl ? (
            <img src={imageUrl} alt="" draggable={false} />
          ) : (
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
  completedAt,
  operators,
}: DraftSquadGridProps): React.JSX.Element {
  const operatorById = operatorIndex(operators).byId
  const squad = resolveDraftSquadPresentation(state)
  const finalized = state.status === 'complete'
  const shareResult: SquadShareResult = {
    mode: 'Draft Mode',
    generatedAt: completedAt ?? new Date(),
    members: state.draftedOperatorIds.map((id) => operatorById.get(id) ?? null),
  }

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

      {finalized ? (
        <div className="draft-finalized-squad-grid">
          <SquadResultGrid result={shareResult} />
        </div>
      ) : (
        <div className="draft-squad-layout">
          <div className="draft-squad-grid" aria-label="Selected squad slots">
            {squad.slots.map((slot) => {
              const operator = slot.operatorId ? (operatorById.get(slot.operatorId) ?? null) : null
              return (
                <div
                  className={`draft-squad-slot draft-squad-slot--${slot.state}`}
                  key={slot.slotNumber}
                  aria-label={`Squad slot ${slot.slotNumber}: ${
                    operator ? operator.name : slot.state === 'valid' ? 'open' : 'unavailable'
                  }`}
                >
                  {operator ? (
                    <DraftRosterAvatar operator={operator} mini />
                  ) : (
                    <DraftEmptySlotFrame slotNumber={slot.slotNumber} variant={slot.state} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
