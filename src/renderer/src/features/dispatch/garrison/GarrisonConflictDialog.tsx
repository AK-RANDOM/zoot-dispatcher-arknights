import { setConflictAssignments } from './garrisonConflictAssignments'
import ModalLayer from '../../../components/common/ModalLayer'
import { useAppDialogs } from '../../../app/AppDialogs'
import { useMemo, useState } from 'react'
import type { Operator } from '../../../../../shared/operators/operator'
import {
  cloneGarrison,
  getGarrisonOperatorConflicts,
  type Garrison,
} from '../../../../../shared/garrison/garrison'
import { useOperatorAppearanceAvatar } from '../../../components/common/operatorAppearance'

function ConflictOperatorIcon({ operator }: { operator: Operator | undefined }): React.JSX.Element {
  // Render a fallback for operators no longer present in the current game dataset.
  return operator ? (
    <KnownConflictOperatorIcon operator={operator} />
  ) : (
    <span className="garrison-conflict-avatar garrison-stage-missing-icon" aria-hidden="true">
      ?
    </span>
  )
}

function KnownConflictOperatorIcon({ operator }: { operator: Operator }): React.JSX.Element {
  const { imageUrl } = useOperatorAppearanceAvatar(operator)
  return imageUrl ? (
    <img
      className="garrison-conflict-avatar"
      data-rarity={operator.rarity}
      src={imageUrl}
      alt=""
      draggable={false}
    />
  ) : (
    <span
      className="garrison-conflict-avatar garrison-stage-missing-icon"
      data-rarity={operator.rarity}
      aria-hidden="true"
    >
      {operator.name.slice(0, 1)}
    </span>
  )
}

export default function GarrisonConflictDialog({
  garrison,
  operators,
  onChange,
  onCancel,
  onApply,
}: {
  garrison: Garrison
  operators: readonly Operator[]
  onChange: (garrison: Garrison) => void
  onCancel: () => void
  onApply: (garrison: Garrison) => void
}): React.JSX.Element {
  const { confirmAction } = useAppDialogs()
  const [byStage, setByStage] = useState(false)
  // Keep original choices available even after a pending edit resolves the conflict.
  const [original] = useState(() => cloneGarrison(garrison))
  const initial = useMemo(() => getGarrisonOperatorConflicts(original), [original])
  const operatorById = useMemo(
    () => new Map(operators.map((operator) => [operator.id, operator] as const)),
    [operators],
  )
  const conflicts = useMemo(() => getGarrisonOperatorConflicts(garrison), [garrison])
  const conflictIds = new Set(conflicts.map((c) => c.operatorId))
  const conflictStages = garrison.stages
    .map((stage) => ({
      stage,
      operatorIds: stage.operatorIds.filter((id) => conflictIds.has(id)),
    }))
    .filter((row) => row.operatorIds.length)
  const assignments = new Map<string, string[]>()
  for (const stage of garrison.stages) {
    for (const id of stage.operatorIds) {
      const assigned = assignments.get(id) ?? []
      assigned.push(stage.id)
      assignments.set(id, assigned)
    }
  }

  const updateStage = (stageId: string, operatorIds: string[]): void => {
    onChange({
      ...garrison,
      stages: garrison.stages.map((stage) =>
        stage.id === stageId ? { ...stage, operatorIds } : stage,
      ),
    })
  }

  const applyChanges = async (): Promise<void> => {
    if (
      conflicts.length > 0 &&
      !(await confirmAction({
        confirmLabel: 'Apply Anyway',
        title:
          conflicts.length === 1
            ? '1 operator conflict remains'
            : conflicts.length + ' operator conflicts remain',
        message:
          'Apply these changes anyway? Allow duplicates will remain enabled because assignments are still duplicated.',
      }))
    )
      return
    onApply(cloneGarrison(garrison))
  }

  return (
    <ModalLayer labelledBy="garrison-conflict-title" onCancel={onCancel}>
      <section className="garrison-conflict-dialog">
        <div className="slot-editor-heading">
          <div>
            <p className="eyebrow">GARRISON</p>
            <h3 id="garrison-conflict-title">Resolve conflicts</h3>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close conflict dialog"
            onClick={onCancel}
          >
            ×
          </button>
        </div>
        <div className="garrison-conflict-tabs" role="group" aria-label="Group conflicts">
          <button type="button" aria-pressed={!byStage} onClick={() => setByStage(false)}>
            By Operator
          </button>
          <button type="button" aria-pressed={byStage} onClick={() => setByStage(true)}>
            By Stage
          </button>
        </div>
        <div key={String(byStage)} className="garrison-conflict-body">
          <div className="garrison-conflict-intro">
            <strong role="status">
              {conflicts.length === 0
                ? 'No conflicts remain.'
                : conflicts.length + ' unresolved conflict' + (conflicts.length === 1 ? '' : 's')}
            </strong>
            {byStage
              ? conflicts.length > 0 && 'Tap a portrait to remove that operator from the stage.'
              : 'Keep each operator on one stage or remove them from all stages.'}
          </div>
          {!byStage ? (
            <div
              className="garrison-conflict-summary"
              aria-label="Conflicting operators and stages"
            >
              {initial.map((conflict) => {
                const id = conflict.operatorId
                const operator = operatorById.get(id)
                const name = operator?.name ?? id
                const active = assignments.get(id) ?? []
                const removed = active.length === 0
                const resolved = active.length <= 1
                const count = conflict.stageIds.length - active.length
                return (
                  <article key={id} className="garrison-conflict-summary-row">
                    <div className="garrison-conflict-summary-operator">
                      <ConflictOperatorIcon operator={operator} />
                      <strong>{name}</strong>
                      {resolved ? (
                        <span className="garrison-conflict-resolved">✓ Resolved</span>
                      ) : (
                        <span>{active.length} stages</span>
                      )}
                    </div>
                    <select
                      aria-label={'Stage to keep for ' + name}
                      data-remove={removed}
                      value={removed ? 'remove' : resolved ? 'stage:' + active[0] : ''}
                      onChange={(event) => {
                        const choice = event.target.value
                        const stages =
                          choice === 'remove'
                            ? []
                            : choice === 'restore'
                              ? conflict.stageIds
                              : [choice.slice(6)]
                        onChange(setConflictAssignments(original, garrison, id, stages))
                      }}
                    >
                      <option value="" disabled hidden>
                        Select stage to keep
                      </option>
                      <option value="remove">Remove from all stages</option>
                      <optgroup label="Keep on">
                        {conflict.stageIds.map((stageId, i) => (
                          <option key={stageId} value={'stage:' + stageId}>
                            {conflict.stageNames[i]}
                          </option>
                        ))}
                      </optgroup>
                      {count > 0 && <option value="restore">Restore original assignments</option>}
                    </select>
                    {count > 0 && (
                      <small>
                        {removed
                          ? 'Will be removed from all ' + count + ' stages.'
                          : 'Will be removed from ' +
                            count +
                            ' other stage' +
                            (count === 1 ? '' : 's') +
                            '.'}
                      </small>
                    )}
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="garrison-conflict-table">
              {conflictStages.map(({ stage, operatorIds }) => (
                <article className="garrison-conflict-row" key={stage.id}>
                  <div className="garrison-conflict-stage">
                    <strong>{stage.name}</strong>
                    <div className="garrison-conflict-operators">
                      {operatorIds.map((operatorId) => {
                        const operator = operatorById.get(operatorId)
                        return (
                          <button
                            type="button"
                            className="garrison-conflict-operator"
                            key={operatorId}
                            title={`Remove ${operator?.name ?? operatorId} from ${stage.name}`}
                            aria-label={`Remove ${operator?.name ?? operatorId} from ${stage.name}`}
                            onClick={() =>
                              updateStage(
                                stage.id,
                                stage.operatorIds.filter((id) => id !== operatorId),
                              )
                            }
                          >
                            <ConflictOperatorIcon operator={operator} />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <div className="garrison-conflict-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      aria-label={`Remove conflicts from ${stage.name}`}
                      title={'Remove all conflicting operators from ' + stage.name}
                      onClick={() =>
                        updateStage(
                          stage.id,
                          stage.operatorIds.filter((id) => !conflictIds.has(id)),
                        )
                      }
                    >
                      Remove conflicts
                    </button>
                    <button
                      type="button"
                      className="danger-button"
                      aria-label={`Clear squad for ${stage.name}`}
                      title={'Clear every operator from ' + stage.name}
                      onClick={() => updateStage(stage.id, [])}
                    >
                      Clear squad
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <div className="garrison-conflict-footer">
          <button type="button" className="secondary-button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="randomize-button" onClick={applyChanges}>
            Apply Changes
          </button>
        </div>
      </section>
    </ModalLayer>
  )
}
