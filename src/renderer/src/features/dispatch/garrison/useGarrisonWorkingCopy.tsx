import { useSetupDraft } from '../draft/useSetupDraft'

import { useState } from 'react'

import {
  cloneGarrison,
  createGarrison,
  type Garrison,
} from '../../../../../shared/garrison/garrison'

import { loadSavedGarrisons } from '../../../persistence/rendererPersistence'

type Dependencies = {
  reportMessage: (message: string) => void
}
export default function useGarrisonWorkingCopy({ reportMessage }: Dependencies) {
  const [liveLibrary, commitLibrary] = useState<Garrison[]>(() => loadSavedGarrisons())
  const [liveWorking, commitWorking] = useState<Garrison>(createGarrison)
  const [liveBaseline, commitBaseline] = useState<Garrison>(() => cloneGarrison(liveWorking))
  const [liveSelectedGarrisonId, commitSelectedGarrisonId] = useState<string | null>(null)
  const [liveUndoWorking, commitUndoWorking] = useState<Garrison | null>(null)
  const [liveRedoWorking, commitRedoWorking] = useState<Garrison | null>(null)
  const setup = useSetupDraft({
    library: liveLibrary,
    working: liveWorking,
    baseline: liveBaseline,
    selectedGarrisonId: liveSelectedGarrisonId,
    undoWorking: liveUndoWorking,
    redoWorking: liveRedoWorking,
  })
  const [library, setLibrary] = setup.field('library', commitLibrary)
  const [working, setWorking] = setup.field('working', commitWorking)
  const [baseline, setBaseline] = setup.field('baseline', commitBaseline)
  const [selectedGarrisonId, setSelectedGarrisonId] = setup.field(
    'selectedGarrisonId',
    commitSelectedGarrisonId,
  )
  const [undoWorking, setUndoWorking] = setup.field('undoWorking', commitUndoWorking)
  const [redoWorking, setRedoWorking] = setup.field('redoWorking', commitRedoWorking)
  const onMessage = setup.draft ? setup.setNotice : reportMessage
  const applySetup = () => {
    commitLibrary(library)
    commitWorking(working)
    commitBaseline(baseline)
    commitSelectedGarrisonId(selectedGarrisonId)
    commitUndoWorking(undoWorking)
    commitRedoWorking(redoWorking)
    setup.onCancel()
    reportMessage(setup.notice || 'Garrison setup applied.')
    return true
  }
  return {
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
  }
}
