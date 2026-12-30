import useGarrisonStageActions from './useGarrisonStageActions'
import useGarrisonLibrary from './useGarrisonLibrary'
import useGarrisonEventSelection from './useGarrisonEventSelection'
import useGarrisonWorkingCopy from './useGarrisonWorkingCopy'
import useCompactDispatchViewport from '../../../hooks/useCompactDispatchViewport'

import { useAppDialogs } from '../../../app/AppDialogs'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { GameLocale, Operator, ReleaseServer } from '../../../../../shared/operators/operator'
import {
  type GarrisonEvent,
  type GarrisonEventStageType,
} from '../../../../../shared/garrison/garrisonEventCatalog'
import {
  garrisonEquals,
  getGarrisonParticipation,
  type Garrison,
} from '../../../../../shared/garrison/garrison'

import { type GarrisonDispatchRequest } from './garrisonDispatch'

import { saveSavedGarrisons } from '../../../persistence/rendererPersistence'
import {
  NameDialogMode,
  StageEditorState,
  ConflictPurpose,
  GARRISON_RECOVERY_KEY,
} from './GarrisonSupport'

export default function useGarrisonSession({
  active = true,
  operators,
  eligibleOperators,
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
}) {
  const { confirmAction, showNotice, chooseSaveBeforeClose } = useAppDialogs()
  const compact = useCompactDispatchViewport()
  const {
    applySetup,
    baseline,
    library,
    liveBaseline,
    liveLibrary,
    liveWorking,
    onMessage,
    redoWorking,
    selectedGarrisonId,
    setBaseline,
    setLibrary,
    setRedoWorking,
    setSelectedGarrisonId,
    setUndoWorking,
    setWorking,
    setup,
    undoWorking,
    working,
  } = useGarrisonWorkingCopy({ reportMessage })
  const [stageEditor, setStageEditor] = useState<StageEditorState | null>(null)
  const [squadMethod, setSquadMethod] = useState<StageEditorState | null>(null)
  const [events, setEvents] = useState<GarrisonEvent[]>([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventsError, setEventsError] = useState<string | null>(null)
  const eventDialog = useRef<HTMLDialogElement>(null)
  const eventTitleId = useId()
  const [eventNotice, setEventNotice] = useState('')
  const [eventId, setEventId] = useState('')
  const [stageType, setStageType] = useState<GarrisonEventStageType>('standard')
  const [draggedStageId, setDraggedStageId] = useState<string | null>(null)
  const [stageDropHint, setStageDropHint] = useState<{
    stageId: string
    placement: 'before' | 'after'
  } | null>(null)
  const [conflictDraft, setConflictDraft] = useState<Garrison | null>(null)
  const [conflictPurpose, setConflictPurpose] = useState<ConflictPurpose | null>(null)
  const [nameDialog, setNameDialog] = useState<{
    mode: NameDialogMode
    initialValue: string
  } | null>(null)

  const selectedGarrison = useMemo(
    () => library.find((garrison) => garrison.id === selectedGarrisonId) ?? null,
    [library, selectedGarrisonId],
  )
  const dirty = useMemo(() => !garrisonEquals(working, baseline), [baseline, working])
  const hasUnsavedChanges =
    !garrisonEquals(liveWorking, liveBaseline) ||
    stageEditor !== null ||
    (!setup.draft && conflictDraft !== null)
  const operatorById = useMemo(
    () => new Map(operators.map((operator) => [operator.id, operator] as const)),
    [operators],
  )
  const stageCountLabel = `${working.stages.length} ${working.stages.length === 1 ? 'stage' : 'stages'}`
  const participation = useMemo(() => getGarrisonParticipation(working), [working])
  const canUndo = stageEditor ? stageEditor.undo !== null : undoWorking !== null
  const canRedo = stageEditor ? stageEditor.redo !== null : redoWorking !== null
  const {
    availableStageTypes,
    eventOptions,
    loadedEventCatalog,
    selectedEvent,
    selectedEventStages,
    selectedStageType,
  } = useGarrisonEventSelection({ eventId, events, metadataRegion, operators, stageType })
  useEffect(() => {
    const catalogKey = JSON.stringify([metadataRegion, gameLocale])
    if (
      !active ||
      (loadedEventCatalog.current?.key === catalogKey &&
        loadedEventCatalog.current.operators === operators)
    )
      return
    let current = true
    setEventsLoading(true)
    setEventsError(null)
    setEvents([])
    setEventId('')
    setEventNotice('')
    window.desktop.getGarrisonEvents(metadataRegion, gameLocale).then(
      (catalog) => {
        if (!current) return
        loadedEventCatalog.current = { key: catalogKey, operators }
        setEvents(catalog)
        setEventsError(null)
        setEventsLoading(false)
      },
      (error: unknown) => {
        if (!current) return
        setEventsError(error instanceof Error ? error.message : 'Event catalog unavailable.')
        setEventsLoading(false)
      },
    )
    return () => {
      current = false
    }
  }, [metadataRegion, gameLocale, operators, active])

  useLayoutEffect(() => {
    saveSavedGarrisons(liveLibrary)
  }, [liveLibrary])

  // Remove recovery copies created by older builds; unfinished work stays in memory.
  useEffect(() => {
    try {
      localStorage.removeItem(GARRISON_RECOVERY_KEY)
    } catch {
      // Storage restrictions do not affect the current working session.
    }
  }, [])

  const manualEditing = stageEditor !== null
  useEffect(() => {
    onManualEditChange?.(manualEditing)
    return () => onManualEditChange?.(false)
  }, [manualEditing, onManualEditChange])

  const lastManualEditReset = useRef(manualEditResetRevision)
  useEffect(() => {
    if (lastManualEditReset.current === manualEditResetRevision) return
    lastManualEditReset.current = manualEditResetRevision
    setStageEditor(null)
    setConflictDraft(null)
    setConflictPurpose(null)
  }, [manualEditResetRevision])

  // Electron waits for an in-app decision before closing or requesting a save.
  useEffect(
    () =>
      window.desktop.onGarrisonCloseDecisionRequested(() => {
        void chooseSaveBeforeClose({
          title: 'Save your Garrison before closing the application?',
          message:
            'Save Garrison saves your working stages and operators. Discard Changes closes without saving.',
        }).then((choice) => window.desktop.completeGarrisonCloseDecision(choice))
      }),
    [chooseSaveBeforeClose],
  )

  useEffect(
    () =>
      window.desktop.onGarrisonCloseSaveFailed(() => {
        showNotice({
          title: 'Garrison could not be saved',
          message: 'Resolve unfinished edits or conflicts, then try again.',
        })
      }),
    [showNotice],
  )

  useEffect(() => {
    window.desktop.setGarrisonCloseDirty(hasUnsavedChanges)
  }, [hasUnsavedChanges])

  useEffect(() => {
    return () => window.desktop.setGarrisonCloseDirty(false)
  }, [])

  const {
    applyWorkingEdit,
    beginNewGarrison,
    confirmDiscardIfNeeded,
    confirmNameDialog,
    deleteSelectedGarrison,
    loadGarrison,
    saveGarrison,
  } = useGarrisonLibrary({
    confirmAction,
    conflictDraft,
    dirty,
    hasUnsavedChanges,
    liveLibrary,
    liveWorking,
    nameDialog,
    onMessage,
    reportMessage,
    selectedGarrison,
    selectedGarrisonId,
    setBaseline,
    setConflictDraft,
    setConflictPurpose,
    setLibrary,
    setNameDialog,
    setRedoWorking,
    setSelectedGarrisonId,
    setStageEditor,
    setUndoWorking,
    setWorking,
    stageEditor,
    working,
  })

  const {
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
  } = useGarrisonStageActions({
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
  })

  const displayedStages =
    stageEditor?.mode === 'new' ? [...working.stages, stageEditor.stage] : working.stages

  return {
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
  }
}
