import GarrisonSetupPanel from './GarrisonSetupPanel'
import GarrisonStageTable from './GarrisonStageTable'
import GarrisonEventDialog from './GarrisonEventDialog'

import GarrisonActionIcon from './GarrisonActionIcon'

import { Activity, memo } from 'react'

import type { GameLocale, Operator, ReleaseServer } from '../../../../../shared/operators/operator'

import { garrisonHasOperatorConflicts } from '../../../../../shared/garrison/garrison'

import GarrisonConflictDialog from './GarrisonConflictDialog'

import GarrisonSquadMethodDialog from './GarrisonSquadMethodDialog'
import { type GarrisonDispatchRequest } from './garrisonDispatch'
import CompactOperatorAvatar from '../../../components/operators/CompactOperatorAvatar'

import TextInputDialog from '../../../components/common/TextInputDialog'

import useGarrisonSession from './useGarrisonSession'

export default memo(function GarrisonPage({
  active = true,
  operators,
  eligibleOperators,
  alterExclusivity,
  metadataRegion,
  gameLocale,
  onMessage: reportMessage,
  onDispatch,
  onManualEditChange,
  manualEditResetRevision = 0,
}: {
  active?: boolean
  operators: readonly Operator[]
  eligibleOperators: readonly Operator[]
  alterExclusivity: boolean
  metadataRegion: ReleaseServer
  gameLocale: GameLocale
  onMessage: (message: string) => void
  onDispatch: (request: GarrisonDispatchRequest) => void
  onManualEditChange?: (editing: boolean) => void
  manualEditResetRevision?: number
}): React.JSX.Element {
  const {
    addEvent,
    addStage,
    applySetup,
    applyWorkingEdit,
    availableStageTypes,
    beginNewGarrison,
    canRedo,
    canUndo,
    cancelStageEditor,
    changeDuplicatePolicy,
    changeStageEditor,
    clearEverySquad,
    clearStageSquad,
    compact,
    confirmDiscardIfNeeded,
    confirmNameDialog,
    confirmStageEditor,
    conflictDraft,
    conflictPurpose,
    deleteSelectedGarrison,
    deleteStage,
    dirty,
    displayedStages,
    draggedStageId,
    editStage,
    eventDialog,
    eventId,
    eventNotice,
    eventOptions,
    eventTitleId,
    events,
    eventsError,
    eventsLoading,
    generateStage,
    library,
    loadGarrison,
    nameDialog,
    onMessage,
    operatorById,
    participation,
    renameStage,
    restoreEdit,
    saveGarrison,
    selectSquadMethod,
    selectedEvent,
    selectedEventStages,
    selectedGarrison,
    selectedGarrisonId,
    selectedStageType,
    setConflictDraft,
    setConflictPurpose,
    setDraggedStageId,
    setEventId,
    setEventNotice,
    setNameDialog,
    setSquadMethod,
    setStageDropHint,
    setStageEditor,
    setStageType,
    setup,
    squadMethod,
    stageCountLabel,
    stageDragOver,
    stageDragStart,
    stageDrop,
    stageDropHint,
    stageEditor,
    stageHandleKeyDown,
    working,
  } = useGarrisonSession({
    active,
    operators,
    eligibleOperators,
    alterExclusivity,
    metadataRegion,
    gameLocale,
    onMessage: reportMessage,
    onDispatch,
    onManualEditChange,
    manualEditResetRevision,
  })
  const content = (
    <>
      <section className="panel squad-panel garrison-panel" aria-labelledby="garrison-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">GET SQUAD • GARRISON</p>
            <h2 id="garrison-heading">Garrison</h2>
          </div>
        </div>

        <GarrisonSetupPanel
          applySetup={applySetup}
          beginNewGarrison={beginNewGarrison}
          changeDuplicatePolicy={changeDuplicatePolicy}
          clearEverySquad={clearEverySquad}
          confirmDiscardIfNeeded={confirmDiscardIfNeeded}
          conflictDraft={conflictDraft}
          deleteSelectedGarrison={deleteSelectedGarrison}
          dirty={dirty}
          library={library}
          loadGarrison={loadGarrison}
          operatorById={operatorById}
          saveGarrison={saveGarrison}
          selectedGarrison={selectedGarrison}
          selectedGarrisonId={selectedGarrisonId}
          setNameDialog={setNameDialog}
          setup={setup}
          stageCountLabel={stageCountLabel}
          stageEditor={stageEditor}
          working={working}
        />

        <section
          className="garrison-participation-summary"
          aria-labelledby="garrison-participants-heading"
        >
          <div className="garrison-participation-heading">
            <h3 id="garrison-participants-heading">Participating Operators</h3>
            <span>
              {stageCountLabel} · {participation.length} unique{' '}
              {participation.length === 1 ? 'operator' : 'operators'}
            </span>
          </div>
          {participation.length === 0 ? (
            <p>No operators assigned yet.</p>
          ) : (
            <div
              className="garrison-participant-list"
              aria-label="Participating operators by stage count"
            >
              {participation.map(({ operatorId, stageCount }) => {
                const operator = operatorById.get(operatorId)
                const label = operator?.name ?? operatorId
                return (
                  <span
                    className="garrison-participant-entry"
                    key={operatorId}
                    title={`${label} — ${stageCount} ${stageCount === 1 ? 'stage' : 'stages'}`}
                    style={{ position: 'relative', display: 'inline-flex' }}
                  >
                    {operator ? (
                      <CompactOperatorAvatar operator={operator} />
                    ) : (
                      <span
                        className="release-representative draft-history__operator-icon garrison-stage-missing-icon"
                        title={operatorId}
                      >
                        ?
                      </span>
                    )}
                    {stageCount >= 2 && (
                      <span
                        className="garrison-participant-count"
                        aria-label={`${stageCount} participating ${stageCount === 1 ? 'stage' : 'stages'}`}
                        style={{
                          position: 'absolute',
                          right: -4,
                          bottom: -4,
                          display: 'grid',
                          minWidth: 19,
                          height: 19,
                          placeItems: 'center',
                          padding: '0 4px',
                          border: '1px solid rgba(255, 255, 255, 0.42)',
                          borderRadius: 999,
                          color: '#fff',
                          background: '#171719',
                          fontSize: '0.62rem',
                          fontWeight: 900,
                          lineHeight: 1,
                        }}
                      >
                        ×{stageCount}
                      </span>
                    )}
                  </span>
                )
              })}
            </div>
          )}
        </section>

        <div className="garrison-stage-quickadd" aria-label="Garrison stage tools">
          <button
            type="button"
            className="randomize-button"
            aria-haspopup="dialog"
            disabled={
              stageEditor !== null || conflictDraft !== null || eventsLoading || !events.length
            }
            onClick={() => {
              setEventNotice('')
              eventDialog.current?.showModal()
            }}
          >
            <GarrisonActionIcon action="event" />
            {eventsLoading ? 'Loading…' : 'Add Event'}
          </button>
          <button
            type="button"
            className="secondary-button garrison-history-toggle"
            disabled={(!canUndo && !canRedo) || conflictDraft !== null}
            onClick={() => restoreEdit(canUndo ? 'undo' : 'redo')}
          >
            <GarrisonActionIcon action={canUndo ? 'undo' : 'redo'} />
            {canUndo ? 'Undo Edit' : 'Redo Edit'}
          </button>
        </div>
        <GarrisonEventDialog
          addEvent={addEvent}
          availableStageTypes={availableStageTypes}
          conflictDraft={conflictDraft}
          eventDialog={eventDialog}
          eventId={eventId}
          eventNotice={eventNotice}
          eventOptions={eventOptions}
          eventTitleId={eventTitleId}
          events={events}
          eventsLoading={eventsLoading}
          selectedEvent={selectedEvent}
          selectedEventStages={selectedEventStages}
          selectedStageType={selectedStageType}
          setEventId={setEventId}
          setEventNotice={setEventNotice}
          setStageType={setStageType}
          stageEditor={stageEditor}
        />
        {eventsError && (
          <p className="garrison-event-error" role="status">
            {eventsError}
          </p>
        )}

        <GarrisonStageTable
          alterExclusivity={alterExclusivity}
          cancelStageEditor={cancelStageEditor}
          changeStageEditor={changeStageEditor}
          clearStageSquad={clearStageSquad}
          compact={compact}
          confirmStageEditor={confirmStageEditor}
          conflictDraft={conflictDraft}
          deleteStage={deleteStage}
          displayedStages={displayedStages}
          draggedStageId={draggedStageId}
          editStage={editStage}
          eligibleOperators={eligibleOperators}
          generateStage={generateStage}
          operatorById={operatorById}
          operators={operators}
          renameStage={renameStage}
          setDraggedStageId={setDraggedStageId}
          setStageDropHint={setStageDropHint}
          stageDragOver={stageDragOver}
          stageDragStart={stageDragStart}
          stageDrop={stageDrop}
          stageDropHint={stageDropHint}
          stageEditor={stageEditor}
          stageHandleKeyDown={stageHandleKeyDown}
          working={working}
        />

        <button
          type="button"
          className="secondary-button garrison-add-stage"
          disabled={stageEditor !== null || conflictDraft !== null}
          onClick={addStage}
        >
          <GarrisonActionIcon action="add" /> Add Stage
        </button>
      </section>

      {squadMethod && (
        <GarrisonSquadMethodDialog
          stage={squadMethod.stage}
          includeManual={squadMethod.mode === 'new' && stageEditor === null}
          onNameChange={(name) =>
            setSquadMethod({
              ...squadMethod,
              stage: { ...squadMethod.stage, name },
            })
          }
          onSelect={selectSquadMethod}
          onCancel={() => setSquadMethod(null)}
        />
      )}

      {nameDialog && (
        <TextInputDialog
          title={
            nameDialog.mode === 'new'
              ? 'New Garrison'
              : nameDialog.mode === 'save'
                ? 'Save Garrison'
                : nameDialog.mode === 'duplicate'
                  ? 'Duplicate Garrison'
                  : 'Rename Garrison'
          }
          initialValue={nameDialog.initialValue}
          inputLabel="Garrison Name"
          showInputLabel
          confirmLabel={
            nameDialog.mode === 'new'
              ? 'Create'
              : nameDialog.mode === 'save'
                ? 'Save'
                : nameDialog.mode === 'duplicate'
                  ? 'Duplicate'
                  : 'Rename'
          }
          onCancel={() => setNameDialog(null)}
          onConfirm={confirmNameDialog}
        />
      )}

      {conflictDraft && (
        <GarrisonConflictDialog
          garrison={conflictDraft}
          operators={operators}
          onChange={setConflictDraft}
          onCancel={() => {
            const purpose = conflictPurpose
            setConflictDraft(null)
            setConflictPurpose(null)
            onMessage(
              purpose === 'disable-cross-stage-duplicates'
                ? 'Duplicate prevention was not enabled; existing stage assignments were left unchanged.'
                : 'Conflict resolution canceled; the stage edit is still unconfirmed.',
            )
          }}
          onApply={(resolved) => {
            const purpose = conflictPurpose
            const mode = stageEditor?.mode ?? 'existing'
            const stageName = stageEditor?.stage.name.trim() || 'Untitled Stage'
            setConflictDraft(null)
            setConflictPurpose(null)
            if (purpose === 'disable-cross-stage-duplicates') {
              const stillConflicted = garrisonHasOperatorConflicts(resolved)
              applyWorkingEdit({
                ...resolved,
                duplicateOperatorsAllowed: stillConflicted,
              })
              onMessage(
                stillConflicted
                  ? 'Changes applied; duplicates remain allowed because conflicts still exist. Save Garrison to keep the change.'
                  : 'Conflicts resolved and cross-stage duplicate prevention enabled. Save Garrison to keep the change.',
              )
              return
            }
            setStageEditor(null)
            const stillConflicted = garrisonHasOperatorConflicts(resolved)
            applyWorkingEdit({
              ...resolved,
              duplicateOperatorsAllowed: stillConflicted || working.duplicateOperatorsAllowed,
            })
            onMessage(
              `${stillConflicted ? 'Unresolved conflicts accepted' : 'Conflicts cleared'} and ${mode === 'new' ? 'added' : 'updated'} stage “${stageName}” in the working Garrison. Save Garrison to keep the change.`,
            )
          }}
        />
      )}
    </>
  )
  return <Activity mode={active ? 'visible' : 'hidden'}>{content}</Activity>
})
