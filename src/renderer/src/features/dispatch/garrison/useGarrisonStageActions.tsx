import type { DragEvent, KeyboardEvent } from 'react'

import { appendEventStages } from '../../../../../shared/garrison/garrisonEventCatalog'
import {
  cloneGarrison,
  cloneGarrisonStage,
  clearAllGarrisonSquads,
  clearGarrisonStageSquad,
  createEventStage,
  createGarrisonStage,
  garrisonEquals,
  garrisonHasOperatorConflicts,
  reorderGarrisonStages,
  normalizeGarrisonStageOperatorIds,
  type GarrisonStage,
} from '../../../../../shared/garrison/garrison'

import { garrisonDispatchExclusions } from './garrisonDispatch'

import { nextStageName, stageEquals } from './GarrisonSupport'

type Dependencies = {
  applyWorkingEdit: (next: import('../../../../../shared/garrison/garrison').Garrison) => void
  confirmAction: ReturnType<typeof import('../../../app/AppDialogs').useAppDialogs>['confirmAction']
  conflictDraft: import('../../../../../shared/garrison/garrison').Garrison | null
  draggedStageId: string | null
  eligibleOperators: readonly import('../../../../../shared/operators/operator').Operator[]
  eventDialog: React.RefObject<HTMLDialogElement | null>
  onDispatch: (request: import('./garrisonDispatch').GarrisonDispatchRequest) => void
  onMessage: (message: string) => void
  redoWorking: import('../../../../../shared/garrison/garrison').Garrison | null
  selectedEvent:
    import('../../../../../shared/garrison/garrisonEventCatalog').GarrisonEvent | undefined
  selectedEventStages: string[]
  selectedStageType: import('../../../../../shared/garrison/garrisonEventCatalog').GarrisonEventStageType
  setConflictDraft: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison | null>
  >
  setConflictPurpose: React.Dispatch<
    React.SetStateAction<import('./GarrisonSupport').ConflictPurpose | null>
  >
  setDraggedStageId: React.Dispatch<React.SetStateAction<string | null>>
  setEventNotice: React.Dispatch<React.SetStateAction<string>>
  setRedoWorking: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison | null>
  >
  setSquadMethod: React.Dispatch<
    React.SetStateAction<import('./GarrisonSupport').StageEditorState | null>
  >
  setStageDropHint: React.Dispatch<
    React.SetStateAction<{ stageId: string; placement: 'before' | 'after' } | null>
  >
  setStageEditor: React.Dispatch<
    React.SetStateAction<import('./GarrisonSupport').StageEditorState | null>
  >
  setUndoWorking: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison | null>
  >
  setWorking: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison>
  >
  squadMethod: import('./GarrisonSupport').StageEditorState | null
  stageEditor: import('./GarrisonSupport').StageEditorState | null
  undoWorking: import('../../../../../shared/garrison/garrison').Garrison | null
  working: import('../../../../../shared/garrison/garrison').Garrison
}
export default function useGarrisonStageActions({
  applyWorkingEdit,
  confirmAction,
  conflictDraft,
  draggedStageId,
  eligibleOperators,
  eventDialog,
  onDispatch,
  onMessage,
  redoWorking,
  selectedEvent,
  selectedEventStages,
  selectedStageType,
  setConflictDraft,
  setConflictPurpose,
  setDraggedStageId,
  setEventNotice,
  setRedoWorking,
  setSquadMethod,
  setStageDropHint,
  setStageEditor,
  setUndoWorking,
  setWorking,
  squadMethod,
  stageEditor,
  undoWorking,
  working,
}: Dependencies) {
  const changeDuplicatePolicy = (allowDuplicates: boolean): void => {
    if (stageEditor || conflictDraft || allowDuplicates === working.duplicateOperatorsAllowed)
      return

    const next = cloneGarrison({
      ...working,
      duplicateOperatorsAllowed: allowDuplicates,
    })
    if (!allowDuplicates && garrisonHasOperatorConflicts(next)) {
      setConflictDraft(next)
      setConflictPurpose('disable-cross-stage-duplicates')
      onMessage(
        'Cross-stage duplicates already exist. Resolve them before duplicate prevention can become active.',
      )
      return
    }

    applyWorkingEdit(next)
    onMessage(
      allowDuplicates
        ? 'Operators may now be reused across stages. Save Garrison to keep the change.'
        : 'Cross-stage duplicate prevention enabled. Save Garrison to keep the change.',
    )
  }

  const addEvent = (): void => {
    if (stageEditor || conflictDraft || !selectedEvent) return
    const names = appendEventStages(working.stages, selectedEvent, selectedStageType)
    if (!names.length) {
      setEventNotice(
        `No new ${selectedStageType.toUpperCase()} stages to add for “${selectedEvent.name}”.`,
      )
      return
    }
    const next = cloneGarrison(working)
    next.stages.push(...names.map((code) => createEventStage(selectedEvent.id, code)))
    applyWorkingEdit(next)
    eventDialog.current?.close()
    const skipped = selectedEventStages.length - names.length
    onMessage(
      `Added ${names.length} stage${names.length === 1 ? '' : 's'} from “${selectedEvent.name}”${skipped ? `; skipped ${skipped} already present` : ''}. Save Garrison to keep the change.`,
    )
  }

  const addStage = (): void => {
    if (stageEditor || conflictDraft) return
    setSquadMethod({
      mode: 'new',
      stage: createGarrisonStage(nextStageName(working.stages)),
      undo: null,
      redo: null,
    })
  }

  const editStage = (stage: GarrisonStage): void => {
    if (stageEditor || conflictDraft) return
    setStageEditor({
      mode: 'existing',
      stage: cloneGarrisonStage(stage),
      undo: null,
      redo: null,
    })
  }

  const generateStage = (stage: GarrisonStage): void => {
    if (conflictDraft || (stageEditor && stageEditor.stage.id !== stage.id)) return
    setSquadMethod(
      stageEditor ?? {
        mode: 'existing',
        stage: cloneGarrisonStage(stage),
        undo: null,
        redo: null,
      },
    )
  }

  const selectSquadMethod = (method: 'manual' | 'standard' | 'draft'): void => {
    if (!squadMethod) return
    const pending = squadMethod
    setSquadMethod(null)
    if (method === 'manual') {
      setStageEditor(pending)
      return
    }
    const excludedOperatorIds = garrisonDispatchExclusions(working, pending.stage.id)
    const eligibleIds = new Set(eligibleOperators.map((operator) => operator.id))
    setStageEditor(null)
    onDispatch({
      mode: method,
      stageName: pending.stage.name.trim() || 'Untitled Stage',
      excludedOperatorIds,
      onCancel: stageEditor ? () => setStageEditor(pending) : undefined,
      onConfirm: (operatorIds) => {
        const normalized = normalizeGarrisonStageOperatorIds(operatorIds)
        if (
          !normalized.length ||
          normalized.length !== operatorIds.length ||
          normalized.some((id) => !eligibleIds.has(id) || excludedOperatorIds.includes(id))
        ) {
          onMessage('This squad cannot be assigned to the Garrison stage. Generate a new squad.')
          return false
        }
        const committed = cloneGarrisonStage({
          ...pending.stage,
          operatorIds: normalized,
        })
        committed.name = committed.name.trim() || 'Untitled Stage'
        const next = cloneGarrison(working)
        next.stages =
          pending.mode === 'new'
            ? [...next.stages, committed]
            : next.stages.map((stage) => (stage.id === committed.id ? committed : stage))
        if (!next.duplicateOperatorsAllowed && garrisonHasOperatorConflicts(next)) return false
        applyWorkingEdit(next)
        onMessage(`Assigned squad to “${committed.name}”. Save Garrison to keep the change.`)
        return true
      },
    })
  }

  const changeStageEditor = (stage: GarrisonStage): void => {
    setStageEditor((current) => {
      if (!current || stageEquals(current.stage, stage)) return current
      return {
        ...current,
        stage: cloneGarrisonStage(stage),
        undo: cloneGarrisonStage(current.stage),
        redo: null,
      }
    })
  }

  const confirmStageEditor = (): void => {
    if (!stageEditor) return
    const committed = cloneGarrisonStage({
      ...stageEditor.stage,
      name: stageEditor.stage.name.trim() || 'Untitled Stage',
    })
    const next = cloneGarrison(working)
    next.stages =
      stageEditor.mode === 'new'
        ? [...next.stages, committed]
        : next.stages.map((stage) => (stage.id === committed.id ? committed : stage))

    if (!next.duplicateOperatorsAllowed && garrisonHasOperatorConflicts(next)) {
      setConflictDraft(next)
      setConflictPurpose('stage-confirm')
      onMessage('Conflict detected. Resolve repeated operators before confirming this stage.')
      return
    }

    const mode = stageEditor.mode
    setStageEditor(null)
    applyWorkingEdit(next)
    onMessage(
      `${mode === 'new' ? 'Added' : 'Updated'} stage “${committed.name}” in the working Garrison. Save Garrison to keep the change.`,
    )
  }

  const cancelStageEditor = (): void => {
    if (!stageEditor) return
    const mode = stageEditor.mode
    setStageEditor(null)
    onMessage(
      mode === 'new'
        ? 'Canceled new stage; no stage was added.'
        : 'Canceled stage edits; the working Garrison was not changed.',
    )
  }

  const renameStage = (stageId: string, name: string): void => {
    if (stageEditor || conflictDraft) return
    const next = cloneGarrison(working)
    next.stages = next.stages.map((stage) => (stage.id === stageId ? { ...stage, name } : stage))
    applyWorkingEdit(next)
  }

  const moveStage = (
    movingStageId: string,
    targetStageId: string,
    placement: 'before' | 'after',
  ): void => {
    if (stageEditor || conflictDraft) return
    const next = reorderGarrisonStages(working, movingStageId, targetStageId, placement)
    if (garrisonEquals(working, next)) return
    applyWorkingEdit(next)
    onMessage('Reordered Garrison stages. Save Garrison to keep the new order.')
  }

  const stageDragStart = (event: DragEvent<HTMLButtonElement>, stageId: string): void => {
    if (stageEditor || conflictDraft) {
      event.preventDefault()
      return
    }
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', stageId)
    setDraggedStageId(stageId)
    setStageDropHint(null)
  }

  const stageDragOver = (event: DragEvent<HTMLDivElement>, stageId: string): void => {
    if (!draggedStageId || draggedStageId === stageId || stageEditor || conflictDraft) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const placement =
      event.clientY <
      event.currentTarget.getBoundingClientRect().top +
        event.currentTarget.getBoundingClientRect().height / 2
        ? 'before'
        : 'after'
    setStageDropHint((current) =>
      current?.stageId === stageId && current.placement === placement
        ? current
        : { stageId, placement },
    )
  }

  const stageDrop = (event: DragEvent<HTMLDivElement>, stageId: string): void => {
    event.preventDefault()
    const movingStageId = draggedStageId
    const placement =
      event.clientY <
      event.currentTarget.getBoundingClientRect().top +
        event.currentTarget.getBoundingClientRect().height / 2
        ? 'before'
        : 'after'
    setDraggedStageId(null)
    setStageDropHint(null)
    if (movingStageId) moveStage(movingStageId, stageId, placement)
  }

  const stageHandleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, stageId: string): void => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    if (stageEditor || conflictDraft) return
    event.preventDefault()
    const currentIndex = working.stages.findIndex((stage) => stage.id === stageId)
    const targetIndex = currentIndex + (event.key === 'ArrowUp' ? -1 : 1)
    const target = working.stages[targetIndex]
    if (target) moveStage(stageId, target.id, event.key === 'ArrowUp' ? 'before' : 'after')
  }

  const clearStageSquad = (stageId: string): void => {
    if (stageEditor || conflictDraft) return
    const stage = working.stages.find((entry) => entry.id === stageId)
    if (!stage?.operatorIds.length) return
    applyWorkingEdit(clearGarrisonStageSquad(working, stageId))
    onMessage(`Cleared operators from “${stage.name}”. Stage retained; use Undo Edit to restore.`)
  }

  const clearEverySquad = async (): Promise<void> => {
    if (stageEditor || conflictDraft || !working.stages.some((stage) => stage.operatorIds.length))
      return
    if (
      !(await confirmAction({
        confirmLabel: 'Clear',
        title: 'Clear all operator assignments?',
        message: 'The stage table will be kept, and you can undo this edit.',
      }))
    )
      return
    applyWorkingEdit(clearAllGarrisonSquads(working))
    onMessage('Cleared all stage squads without removing any stages. Use Undo Edit to restore.')
  }

  const deleteStage = async (stageId: string): Promise<void> => {
    if (stageEditor || conflictDraft) return
    const stage = working.stages.find((candidate) => candidate.id === stageId)
    if (!stage) return
    if (
      stage.operatorIds.length > 0 &&
      !(await confirmAction({
        confirmLabel: 'Delete',
        title: `Delete stage “${stage.name}”?`,
        message: `This removes the stage and its ${stage.operatorIds.length} operator assignment${stage.operatorIds.length === 1 ? '' : 's'}.`,
      }))
    )
      return
    const next = cloneGarrison(working)
    next.stages = next.stages.filter((candidate) => candidate.id !== stageId)
    applyWorkingEdit(next)
    onMessage(
      `Deleted stage “${stage.name}” from the working Garrison. Save Garrison to keep the change.`,
    )
  }

  const restoreEdit = (direction: 'undo' | 'redo'): void => {
    if (conflictDraft) return
    const opposite = direction === 'undo' ? 'redo' : 'undo'
    const action = direction === 'undo' ? 'Undid' : 'Redid'
    if (stageEditor) {
      if (!stageEditor[direction]) return
      setStageEditor((current) =>
        current?.[direction]
          ? {
              ...current,
              stage: cloneGarrisonStage(current[direction]),
              [direction]: null,
              [opposite]: cloneGarrisonStage(current.stage),
            }
          : current,
      )
      onMessage(`${action} the previous stage edit.`)
      return
    }
    const snapshot = direction === 'undo' ? undoWorking : redoWorking
    if (!snapshot) return
    setUndoWorking(direction === 'undo' ? null : cloneGarrison(working))
    setRedoWorking(direction === 'redo' ? null : cloneGarrison(working))
    setWorking(cloneGarrison(snapshot))
    onMessage(`${action} the previous Garrison edit.`)
  }
  return {
    addEvent,
    addStage,
    cancelStageEditor,
    changeDuplicatePolicy,
    changeStageEditor,
    clearEverySquad,
    clearStageSquad,
    confirmStageEditor,
    deleteStage,
    editStage,
    generateStage,
    renameStage,
    restoreEdit,
    selectSquadMethod,
    stageDragOver,
    stageDragStart,
    stageDrop,
    stageHandleKeyDown,
  }
}
