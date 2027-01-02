import { operatorIndex } from '../../../../../shared/operators/operatorIndex'
import useCompactDispatchViewport from '../../../hooks/useCompactDispatchViewport'
import { useMemo, useState } from 'react'
import type { Operator } from '../../../../../shared/operators/operator'
import {
  GARRISON_STAGE_CAPACITY,
  normalizeGarrisonStageOperatorIds,
  type GarrisonStage,
} from '../../../../../shared/garrison/garrison'
import OperatorSelector, {
  type OperatorSelectorOption,
} from '../../../components/operators/OperatorSelector'
import { DraftEmptySlotFrame, DraftRosterAvatar } from '../draft/DraftSquadGrid'
import ModalLayer from '../../../components/common/ModalLayer'
import GarrisonActionIcon from './GarrisonActionIcon'
import RollSlot from '../../../components/operators/RollSlot'
import OperatorCard from '../../../components/operators/OperatorCard'
import { useCardDesign } from '../../../persistence/cardDesignPreferences'

const PRIMARY_SLOT_COUNT = GARRISON_STAGE_CAPACITY - 1

type StageEditorMode = 'new' | 'existing'

function conflictReason(stageNames: readonly string[]): string {
  return `Assigned to ${stageNames.join(', ')}`
}

export default function GarrisonStageEditor({
  mode,
  stage,
  otherStages,
  duplicateOperatorsAllowed,
  alterExclusivity,
  operators,
  eligibleOperators,
  onChange,
  onCancel,
  onConfirm,
  onGenerate,
}: {
  mode: StageEditorMode
  stage: GarrisonStage
  otherStages: readonly GarrisonStage[]
  duplicateOperatorsAllowed: boolean
  alterExclusivity: boolean
  operators: readonly Operator[]
  eligibleOperators: readonly Operator[]
  onChange: (stage: GarrisonStage) => void
  onCancel: () => void
  onConfirm: () => void
  onGenerate: () => void
}): React.JSX.Element {
  const [editingSlotIndex, setEditingSlotIndex] = useState<number | null>(null)
  const cardDesign = useCardDesign()
  const operatorById = operatorIndex(operators).byId
  const editingOperatorId =
    editingSlotIndex === null ? null : (stage.operatorIds[editingSlotIndex] ?? null)

  const crossStageAssignments = useMemo(() => {
    const stagesByOperator = new Map<string, string[]>()
    if (duplicateOperatorsAllowed) return stagesByOperator

    for (const otherStage of otherStages) {
      for (const operatorId of new Set(otherStage.operatorIds)) {
        const stageNames = stagesByOperator.get(operatorId) ?? []
        stageNames.push(otherStage.name)
        stagesByOperator.set(operatorId, stageNames)
      }
    }
    return stagesByOperator
  }, [duplicateOperatorsAllowed, otherStages])

  const operatorOptions = useMemo<OperatorSelectorOption[]>(() => {
    const reservedInStage = new Set(
      stage.operatorIds.filter((operatorId, index) => index !== editingSlotIndex && operatorId),
    )
    const reservedAlterGroups = new Set(
      stage.operatorIds
        .filter((_, index) => index !== editingSlotIndex)
        .map((operatorId) => operatorById.get(operatorId)?.alterGroup)
        .filter((group): group is string => Boolean(group)),
    )
    const reservedMandatoryGroups = new Set(
      [...reservedInStage]
        .map((id) => operatorById.get(id)?.mandatoryExclusivityGroup)
        .filter(Boolean),
    )

    return eligibleOperators
      .map((operator) => {
        const conflictingStages = crossStageAssignments.get(operator.id) ?? []
        const reason =
          reservedInStage.has(operator.id) ||
          Boolean(
            operator.mandatoryExclusivityGroup &&
            reservedMandatoryGroups.has(operator.mandatoryExclusivityGroup),
          )
            ? 'Already in squad'
            : alterExclusivity &&
                operator.alterGroup &&
                reservedAlterGroups.has(operator.alterGroup)
              ? 'Alter in squad'
              : conflictingStages.length > 0
                ? conflictReason(conflictingStages)
                : undefined
        return {
          key: operator.id,
          label: operator.name,
          operator,
          aliases: [operator.subclass.name],
          disabled: Boolean(reason),
          disabledReason: reason,
        }
      })
      .sort(
        (left, right) =>
          right.operator.rarity - left.operator.rarity || left.label.localeCompare(right.label),
      )
  }, [
    alterExclusivity,
    crossStageAssignments,
    editingSlotIndex,
    eligibleOperators,
    operatorById,
    stage.operatorIds,
  ])

  // Only direct edits roll. Removing a slot can shift the entire remaining roster.
  const [edits, setEdits] = useState<Record<number, number>>({})
  const replaceSlot = (slotIndex: number, operatorId: string): void => {
    if (operatorOptions.find((option) => option.operator.id === operatorId)?.disabled) return
    const target = Math.min(slotIndex, stage.operatorIds.length)
    if (stage.operatorIds[target] !== operatorId) {
      setEdits((previous) => ({ ...previous, [target]: (previous[target] ?? 0) + 1 }))
    }
    const next = [...stage.operatorIds]
    if (slotIndex < next.length) next[slotIndex] = operatorId
    else next.push(operatorId)
    onChange({
      ...stage,
      operatorIds: normalizeGarrisonStageOperatorIds(next),
    })
  }

  const clearSlot = (slotIndex: number): void => {
    onChange({
      ...stage,
      operatorIds: normalizeGarrisonStageOperatorIds(
        stage.operatorIds.filter((_, index) => index !== slotIndex),
      ),
    })
    if (editingSlotIndex === slotIndex) setEditingSlotIndex(null)
  }

  const openSlot = (slotIndex: number): void => {
    const occupied = Boolean(stage.operatorIds[slotIndex])
    if (!occupied && stage.operatorIds.length >= GARRISON_STAGE_CAPACITY) return
    setEditingSlotIndex(slotIndex)
  }

  const rosterSlot = (slotIndex: number): React.JSX.Element => {
    const operatorId = stage.operatorIds[slotIndex]
    const operator = operatorId ? (operatorById.get(operatorId) ?? null) : null
    const slotNumber = slotIndex + 1

    if (cardDesign === 'locked') {
      const actions = (
        <div className="draft-operator-actions">
          <button type="button" onClick={() => openSlot(slotIndex)}>
            {operatorId ? 'Modify' : 'Add'}
          </button>
          {operatorId && (
            <button type="button" onClick={() => clearSlot(slotIndex)}>
              Clear
            </button>
          )}
        </div>
      )
      return (
        <div className="draft-squad-slot garrison-stage-slot" key={slotNumber}>
          <RollSlot roll={String(edits[slotIndex] ?? 0)}>
            {operator ? (
              <OperatorCard forceCompact operator={operator} overlay={actions} />
            ) : (
              <DraftEmptySlotFrame
                slotNumber={slotNumber}
                variant="valid"
                label={operatorId || undefined}
                overlay={actions}
              />
            )}
          </RollSlot>
        </div>
      )
    }

    return (
      <div
        className="draft-squad-slot draft-squad-slot--valid garrison-stage-slot is-interactive standard-slot-action-card"
        key={slotNumber}
        role="button"
        tabIndex={0}
        aria-label={`Stage squad slot ${slotNumber}: ${operator?.name ?? (operatorId || 'open')}`}
        onClick={() => openSlot(slotIndex)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          openSlot(slotIndex)
        }}
      >
        {operator ? (
          <DraftRosterAvatar operator={operator} mini />
        ) : operatorId ? (
          <div className="draft-squad-slot__frame draft-squad-slot__frame--valid garrison-unresolved-slot">
            <span className="draft-squad-slot__number">{slotNumber}</span>
            <strong>{operatorId}</strong>
          </div>
        ) : (
          <DraftEmptySlotFrame slotNumber={slotNumber} variant="valid" />
        )}
        <div
          className="standard-slot-actions-overlay"
          aria-label={`Actions for stage slot ${slotNumber}`}
        >
          <div className="draft-operator-actions">
            <button
              type="button"
              className="draft-operator-action draft-operator-action--pick"
              onClick={(event) => {
                event.stopPropagation()
                openSlot(slotIndex)
              }}
            >
              {operatorId ? 'Modify' : 'Add'}
            </button>
            {operatorId && (
              <button
                type="button"
                className="draft-operator-action draft-operator-action--hold-cost"
                onClick={(event) => {
                  event.stopPropagation()
                  clearSlot(slotIndex)
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const compact = useCompactDispatchViewport()
  const actions = (
    <div className="garrison-stage-editor-actions" aria-label="Stage editor actions">
      <button
        type="button"
        className="danger-button"
        aria-label="Clear squad"
        title="Clear squad"
        disabled={stage.operatorIds.length === 0}
        onClick={() => {
          setEditingSlotIndex(null)
          onChange({ ...stage, operatorIds: [] })
        }}
      >
        <GarrisonActionIcon action="clear" />
        <span className="garrison-stage-editor-action-label">Clear</span>
      </button>
      <button
        type="button"
        className="secondary-button"
        aria-label="Generate squad"
        title="Generate squad · Standard Dispatch / Draft"
        onClick={onGenerate}
      >
        <GarrisonActionIcon action="generate" />
        <span className="garrison-stage-editor-action-label">Generate</span>
      </button>
      <button
        type="button"
        className="secondary-button"
        aria-label="Cancel squad edits"
        title="Cancel"
        onClick={onCancel}
      >
        <GarrisonActionIcon action="cancel" />
        <span className="garrison-stage-editor-action-label">Cancel</span>
      </button>
      <button
        type="button"
        className="randomize-button"
        aria-label="Confirm squad"
        title="Confirm squad"
        onClick={onConfirm}
      >
        <GarrisonActionIcon action="confirm" />
        <span className="garrison-stage-editor-action-label">Confirm</span>
      </button>
    </div>
  )
  const editor = (
    <section
      className="garrison-stage-editor"
      aria-label={`${mode === 'new' ? 'Add' : 'Edit'} Garrison stage`}
    >
      <div className="draft-selected-squad">
        <div className="draft-squad-layout garrison-roster-layout">
          <div className="draft-squad-grid" aria-label="Garrison stage squad slots 1 through 12">
            {Array.from({ length: PRIMARY_SLOT_COUNT }, (_, slotIndex) => rosterSlot(slotIndex))}
          </div>

          <div className="garrison-roster-controls garrison-stage-editor-side">
            <div
              className="garrison-stage-editor-thirteenth"
              aria-label="Garrison stage squad slot 13"
            >
              {rosterSlot(PRIMARY_SLOT_COUNT)}
            </div>
          </div>
        </div>
      </div>

      {!compact && actions}
      {editingSlotIndex !== null && (
        <ModalLayer
          labelledBy="garrison-operator-picker-title"
          onCancel={() => setEditingSlotIndex(null)}
        >
          <div
            className="slot-editor-backdrop"
            role="presentation"
            onMouseDown={() => setEditingSlotIndex(null)}
          >
            <div
              className="slot-editor garrison-operator-picker"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="slot-editor-heading">
                <div>
                  <p className="eyebrow">GARRISON OPERATOR</p>
                  <h3 id="garrison-operator-picker-title">
                    {editingOperatorId ? 'Modify Operator' : 'Add Operator'}
                  </h3>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Close operator picker"
                  onClick={() => setEditingSlotIndex(null)}
                >
                  ×
                </button>
              </div>
              <div className="garrison-operator-picker-search">
                <OperatorSelector
                  allowShowAll
                  options={operatorOptions}
                  valueKey={null}
                  includeInternalId={false}
                  placeholder="Search eligible operators…"
                  onSelect={(option) => {
                    if (!option || option.disabled) return
                    replaceSlot(editingSlotIndex, option.operator.id)
                    setEditingSlotIndex(null)
                  }}
                />
                {!duplicateOperatorsAllowed && (
                  <small className="garrison-operator-picker-note">
                    Operators on other stages appear in search but are unavailable.
                  </small>
                )}
              </div>
              <div className="slot-editor-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setEditingSlotIndex(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </ModalLayer>
      )}
    </section>
  )
  if (!compact) return editor
  return (
    <ModalLayer labelledBy="stage-mobile-title" onCancel={onCancel}>
      <div className="stage-mobile">
        <header>
          <div>
            <small>GARRISON SQUAD</small>
            <h3 id="stage-mobile-title">{stage.name.trim() || 'Untitled Stage'}</h3>
          </div>
          <button type="button" aria-label="Close squad editor" onClick={onCancel}>
            ×
          </button>
        </header>
        <div className="stage-mobile-scroll">{editor}</div>
        {actions}
      </div>
    </ModalLayer>
  )
}
