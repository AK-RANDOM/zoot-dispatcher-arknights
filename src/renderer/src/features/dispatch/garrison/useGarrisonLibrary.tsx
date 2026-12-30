import { useEffect } from 'react'

import {
  cloneGarrison,
  createGarrison,
  createGarrisonStage,
  garrisonEquals,
  garrisonHasOperatorConflicts,
  type Garrison,
} from '../../../../../shared/garrison/garrison'

import { saveSavedGarrisons } from '../../../persistence/rendererPersistence'

type Dependencies = {
  confirmAction: ReturnType<typeof import('../../../app/AppDialogs').useAppDialogs>['confirmAction']
  conflictDraft: import('../../../../../shared/garrison/garrison').Garrison | null
  dirty: boolean
  hasUnsavedChanges: boolean
  liveLibrary: import('../../../../../shared/garrison/garrison').Garrison[]
  liveWorking: import('../../../../../shared/garrison/garrison').Garrison
  nameDialog: { mode: import('./GarrisonSupport').NameDialogMode; initialValue: string } | null
  onMessage: (message: string) => void
  reportMessage: (message: string) => void
  selectedGarrison: import('../../../../../shared/garrison/garrison').Garrison | null
  selectedGarrisonId: string | null
  setBaseline: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison>
  >
  setConflictDraft: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison | null>
  >
  setConflictPurpose: React.Dispatch<
    React.SetStateAction<import('./GarrisonSupport').ConflictPurpose | null>
  >
  setLibrary: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison[]>
  >
  setNameDialog: React.Dispatch<
    React.SetStateAction<{
      mode: import('./GarrisonSupport').NameDialogMode
      initialValue: string
    } | null>
  >
  setRedoWorking: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison | null>
  >
  setSelectedGarrisonId: React.Dispatch<React.SetStateAction<string | null>>
  setStageEditor: React.Dispatch<
    React.SetStateAction<import('./GarrisonSupport').StageEditorState | null>
  >
  setUndoWorking: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison | null>
  >
  setWorking: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/garrison/garrison').Garrison>
  >
  stageEditor: import('./GarrisonSupport').StageEditorState | null
  working: import('../../../../../shared/garrison/garrison').Garrison
}
export default function useGarrisonLibrary({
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
}: Dependencies) {
  const resetHistory = (): void => {
    setUndoWorking(null)
    setRedoWorking(null)
  }

  const applyWorkingEdit = (next: Garrison): void => {
    if (garrisonEquals(working, next)) return
    setUndoWorking(cloneGarrison(working))
    setRedoWorking(null)
    setWorking(cloneGarrison(next))
  }

  const beginNewGarrison = (): void => {
    setNameDialog({ mode: 'new', initialValue: '' })
  }

  const confirmDiscardIfNeeded = async (action: () => void): Promise<boolean> => {
    if (
      hasUnsavedChanges &&
      !(await confirmAction({
        confirmLabel: 'Discard',
        title: 'Discard unsaved Garrison changes?',
        message: 'Your saved Garrisons will not be changed.',
      }))
    )
      return false
    action()
    return true
  }

  const loadGarrison = (garrison: Garrison): void => {
    const next = cloneGarrison(garrison)
    setWorking(next)
    setBaseline(cloneGarrison(next))
    setSelectedGarrisonId(garrison.id)
    setStageEditor(null)
    setConflictDraft(null)
    setConflictPurpose(null)
    resetHistory()
    onMessage(`Opened Garrison “${garrison.name}”.`)
  }

  const persistGarrison = (candidate: Garrison, recordUndo = false): void => {
    const normalizedName = candidate.name.trim() || 'Untitled Garrison'
    const saved = cloneGarrison({ ...candidate, name: normalizedName })
    if (recordUndo && !garrisonEquals(working, saved)) {
      setUndoWorking(cloneGarrison(working))
      setRedoWorking(null)
    }
    setWorking(saved)
    setBaseline(cloneGarrison(saved))
    setSelectedGarrisonId(saved.id)
    setConflictDraft(null)
    setConflictPurpose(null)
    setLibrary((current) => {
      const existingIndex = current.findIndex((garrison) => garrison.id === saved.id)
      if (existingIndex < 0) return [...current, saved]
      return current.map((garrison) => (garrison.id === saved.id ? saved : garrison))
    })
    onMessage(
      selectedGarrison
        ? `Saved changes to Garrison “${saved.name}”.`
        : `Saved Garrison “${saved.name}”.`,
    )
  }

  const saveGarrison = (): void => {
    if (stageEditor || conflictDraft) return
    if (selectedGarrisonId === null && working.name === 'Untitled Garrison') {
      setNameDialog({ mode: 'save', initialValue: '' })
      return
    }
    persistGarrison(
      cloneGarrison({
        ...working,
        name: working.name.trim() || 'Untitled Garrison',
      }),
    )
  }

  // Persist synchronously before acknowledging Electron's close request.
  // Unconfirmed manual edits must be confirmed or canceled before saving.
  useEffect(() => {
    return window.desktop.onGarrisonCloseSaveRequested(() => {
      if (stageEditor || conflictDraft) {
        reportMessage(
          'Confirm or cancel unfinished Garrison squad edits before saving and closing.',
        )
        window.desktop.completeGarrisonCloseSave(false)
        return
      }
      try {
        const candidate = cloneGarrison(liveWorking)
        if (!candidate.duplicateOperatorsAllowed && garrisonHasOperatorConflicts(candidate)) {
          reportMessage('Resolve duplicate assignments before saving and closing.')
          window.desktop.completeGarrisonCloseSave(false)
          return
        }
        const saved = cloneGarrison({
          ...candidate,
          name: candidate.name.trim() || 'Untitled Garrison',
        })
        const nextLibrary = liveLibrary.some((item) => item.id === saved.id)
          ? liveLibrary.map((item) => (item.id === saved.id ? saved : item))
          : [...liveLibrary, saved]
        saveSavedGarrisons(nextLibrary)
        window.desktop.completeGarrisonCloseSave(true)
      } catch (error) {
        reportMessage(
          error instanceof Error
            ? `Could not save Garrison: ${error.message}`
            : 'Could not save Garrison.',
        )
        window.desktop.completeGarrisonCloseSave(false)
      }
    })
  }, [liveWorking, liveLibrary, stageEditor, conflictDraft, reportMessage])

  const deleteSelectedGarrison = async (): Promise<void> => {
    if (!selectedGarrison || stageEditor || conflictDraft) return
    const extra = dirty ? ' Unsaved working changes will also be discarded.' : ''
    if (
      !(await confirmAction({
        confirmLabel: 'Delete',
        title: `Delete Garrison “${selectedGarrison.name}”?`,
        message: `This removes the Garrison from your saved Garrisons.${extra}`,
      }))
    )
      return
    setLibrary((current) => current.filter((garrison) => garrison.id !== selectedGarrison.id))
    const deletedName = selectedGarrison.name
    const next = createGarrison()
    setWorking(next)
    setBaseline(cloneGarrison(next))
    setSelectedGarrisonId(null)
    resetHistory()
    onMessage(`Deleted Garrison “${deletedName}”.`)
  }

  const confirmNameDialog = (name: string): void => {
    const action = nameDialog
    if (!action) return
    if (action.mode === 'new') {
      confirmDiscardIfNeeded(() => {
        const next = createGarrison(name)
        setWorking(next)
        setBaseline(cloneGarrison(next))
        setSelectedGarrisonId(null)
        setStageEditor(null)
        setConflictDraft(null)
        setConflictPurpose(null)
        resetHistory()
        setNameDialog(null)
        onMessage('Started a new Garrison.')
      })
      return
    }
    setNameDialog(null)
    if (action.mode === 'save') {
      persistGarrison(cloneGarrison({ ...working, name }))
      return
    }
    if (action.mode === 'rename') {
      applyWorkingEdit({ ...working, name })
      onMessage('Garrison renamed in the working copy. Save Garrison to keep the change.')
      return
    }

    const duplicate = cloneGarrison(working)
    duplicate.id = createGarrison(name).id
    duplicate.name = name.trim() || `${working.name} copy`
    duplicate.stages = duplicate.stages.map((stage) => ({
      ...stage,
      id: createGarrisonStage(stage.name).id,
    }))
    setLibrary((current) => [...current, duplicate])
    setWorking(duplicate)
    setBaseline(cloneGarrison(duplicate))
    setSelectedGarrisonId(duplicate.id)
    resetHistory()
    onMessage(`Duplicated Garrison as “${duplicate.name}”.`)
  }
  return {
    applyWorkingEdit,
    beginNewGarrison,
    confirmDiscardIfNeeded,
    confirmNameDialog,
    deleteSelectedGarrison,
    loadGarrison,
    saveGarrison,
  }
}
