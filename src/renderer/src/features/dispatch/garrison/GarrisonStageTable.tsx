import GarrisonActionIcon from './GarrisonActionIcon'

import { Fragment } from 'react'

import GarrisonStageEditor from './GarrisonStageEditor'

import CompactOperatorAvatar from '../../../components/operators/CompactOperatorAvatar'

import { StageActions } from './GarrisonSupport'

type Props = Pick<
  ReturnType<typeof import('./useGarrisonSession').default>,
  | 'cancelStageEditor'
  | 'changeStageEditor'
  | 'clearStageSquad'
  | 'compact'
  | 'confirmStageEditor'
  | 'conflictDraft'
  | 'deleteStage'
  | 'displayedStages'
  | 'draggedStageId'
  | 'editStage'
  | 'generateStage'
  | 'operatorById'
  | 'renameStage'
  | 'setDraggedStageId'
  | 'setStageDropHint'
  | 'stageDragOver'
  | 'stageDragStart'
  | 'stageDrop'
  | 'stageDropHint'
  | 'stageEditor'
  | 'stageHandleKeyDown'
  | 'working'
> & {
  alterExclusivity: Parameters<typeof import('./useGarrisonSession').default>[0]['alterExclusivity']
  eligibleOperators: Parameters<
    typeof import('./useGarrisonSession').default
  >[0]['eligibleOperators']
  operators: Parameters<typeof import('./useGarrisonSession').default>[0]['operators']
}
export default function GarrisonStageTable({
  alterExclusivity,
  cancelStageEditor,
  changeStageEditor,
  clearStageSquad,
  compact,
  confirmStageEditor,
  conflictDraft,
  deleteStage,
  displayedStages,
  draggedStageId,
  editStage,
  eligibleOperators,
  generateStage,
  operatorById,
  operators,
  renameStage,
  setDraggedStageId,
  setStageDropHint,
  stageDragOver,
  stageDragStart,
  stageDrop,
  stageDropHint,
  stageEditor,
  stageHandleKeyDown,
  working,
}: Props): React.JSX.Element {
  return (
    <div className="garrison-stage-table" role="table" aria-label="Garrison stages">
      <div className="garrison-stage-row garrison-stage-row--header" role="row">
        <span role="columnheader">Stage name</span>
        <span role="columnheader">Squad</span>
        <span role="columnheader">Actions</span>
      </div>
      {displayedStages.length === 0 ? (
        <div className="garrison-empty-stages">No stages yet. Add a stage to begin.</div>
      ) : (
        displayedStages.map((stage) => (
          <Fragment key={stage.id}>
            <div
              className={[
                'garrison-stage-row',
                draggedStageId === stage.id ? 'is-dragging' : '',
                stageDropHint?.stageId === stage.id ? `is-drop-${stageDropHint.placement}` : '',
              ]
                .filter(Boolean)
                .join(' ')}
              role="row"
              onDragOver={(event) => stageDragOver(event, stage.id)}
              onDrop={(event) => stageDrop(event, stage.id)}
            >
              <div className="garrison-stage-name-cell" role="cell">
                <button
                  type="button"
                  className="garrison-stage-drag-handle"
                  draggable={stageEditor === null && conflictDraft === null}
                  disabled={stageEditor !== null || conflictDraft !== null}
                  aria-label={`Reorder ${stage.name}; use Up or Down arrow keys`}
                  title="Drag to reorder; use Up/Down arrow keys when focused"
                  onDragStart={(event) => stageDragStart(event, stage.id)}
                  onDragEnd={() => {
                    setDraggedStageId(null)
                    setStageDropHint(null)
                  }}
                  onKeyDown={(event) => stageHandleKeyDown(event, stage.id)}
                >
                  <span aria-hidden="true">⠿</span>
                </button>
                <label className="garrison-stage-name">
                  <span className="sr-only">Stage name</span>
                  <input
                    type="text"
                    value={stageEditor?.stage.id === stage.id ? stageEditor.stage.name : stage.name}
                    disabled={
                      (stageEditor !== null && stageEditor.stage.id !== stage.id) ||
                      conflictDraft !== null
                    }
                    onChange={(event) =>
                      stageEditor?.stage.id === stage.id
                        ? changeStageEditor({
                            ...stageEditor.stage,
                            name: event.target.value,
                          })
                        : renameStage(stage.id, event.target.value)
                    }
                  />
                </label>
              </div>
              <div className="garrison-stage-squad-preview" role="cell">
                {stageEditor?.stage.id === stage.id ? null : stage.operatorIds.length === 0 ? (
                  <span className="garrison-stage-squad-placeholder">Empty</span>
                ) : (
                  <div
                    className="garrison-stage-squad-icons"
                    aria-label={`${stage.operatorIds.length} assigned operators`}
                  >
                    {stage.operatorIds.map((operatorId) => {
                      const operator = operatorById.get(operatorId)
                      return operator ? (
                        <CompactOperatorAvatar key={operatorId} operator={operator} />
                      ) : (
                        <span
                          key={operatorId}
                          className="release-representative draft-history__operator-icon garrison-stage-missing-icon"
                          title={operatorId}
                        >
                          ?
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
              <div className="garrison-stage-actions" role="cell">
                <StageActions
                  compact={compact}
                  name={stage.name}
                  disabled={stageEditor !== null || conflictDraft !== null}
                >
                  <button
                    type="button"
                    className="secondary-button garrison-stage-icon-button"
                    aria-label={`Edit ${stage.name}`}
                    title="Edit"
                    disabled={stageEditor !== null || conflictDraft !== null}
                    onClick={() => editStage(stage)}
                  >
                    <GarrisonActionIcon action="rename" />
                    {compact && 'Edit stage'}
                  </button>
                  <button
                    type="button"
                    className="secondary-button garrison-stage-icon-button"
                    aria-label={`Generate squad for ${stage.name}`}
                    title="Generate squad · Standard / Draft"
                    disabled={stageEditor !== null || conflictDraft !== null}
                    onClick={() => generateStage(stage)}
                  >
                    <GarrisonActionIcon action="generate" />
                    {compact && 'Generate squad'}
                  </button>
                  <button
                    type="button"
                    className="secondary-button garrison-stage-icon-button"
                    aria-label={`Clear squad for ${stage.name}`}
                    disabled={
                      stageEditor !== null ||
                      conflictDraft !== null ||
                      stage.operatorIds.length === 0
                    }
                    onClick={() => clearStageSquad(stage.id)}
                    title={`Clear operators from ${stage.name} without deleting the stage`}
                  >
                    <GarrisonActionIcon action="clear" />
                    {compact && 'Clear squad'}
                  </button>
                  <button
                    type="button"
                    className="danger-button garrison-stage-icon-button"
                    aria-label={`Delete ${stage.name}`}
                    title="Delete stage"
                    disabled={stageEditor !== null || conflictDraft !== null}
                    onClick={() => deleteStage(stage.id)}
                  >
                    <GarrisonActionIcon action="delete" />
                    {compact && 'Delete stage'}
                  </button>
                </StageActions>
              </div>
            </div>
            {stageEditor?.stage.id === stage.id && (
              <div className="garrison-stage-editor-inline" role="row">
                <GarrisonStageEditor
                  mode={stageEditor.mode}
                  stage={stageEditor.stage}
                  otherStages={working.stages.filter((entry) => entry.id !== stageEditor.stage.id)}
                  duplicateOperatorsAllowed={working.duplicateOperatorsAllowed}
                  alterExclusivity={alterExclusivity}
                  operators={operators}
                  eligibleOperators={eligibleOperators}
                  onChange={changeStageEditor}
                  onCancel={cancelStageEditor}
                  onConfirm={confirmStageEditor}
                  onGenerate={() => generateStage(stageEditor.stage)}
                />
              </div>
            )}
          </Fragment>
        ))
      )}
    </div>
  )
}
