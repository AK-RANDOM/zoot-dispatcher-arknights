import { readRendererPersistence } from '../../../persistence/rendererPersistenceStorage'
import { useSetupDraft } from '../draft/useSetupDraft'

import { useState } from 'react'

import { squadBoundsAreSimple } from '../../../components/constraints/squadConstraintModes'

type Dependencies = {
  commitChainMode: React.Dispatch<React.SetStateAction<boolean>>
  commitConstraints: (
    update: (
      current: import('../../../../../shared/squad/constraints').RandomizerConstraints,
    ) => import('../../../../../shared/squad/constraints').RandomizerConstraints,
  ) => void
  liveChainMode: boolean
  liveConstraints: import('../../../../../shared/squad/constraints').RandomizerConstraints
  reportMessage: (message: string) => void
  savePresets: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/squad/presets').StoredSquadPreset[]>
  >
  savedPresets: import('../../../../../shared/squad/presets').StoredSquadPreset[]
}
export default function useStandardConfiguration({
  commitChainMode,
  commitConstraints,
  liveChainMode,
  liveConstraints,
  reportMessage,
  savePresets,
  savedPresets,
}: Dependencies) {
  const [liveMode, commitMode] = useState<'simple' | 'advanced'>(() =>
    squadBoundsAreSimple(liveConstraints) ? 'simple' : 'advanced',
  )
  const [livePresetId, commitPresetId] = useState('builtin:none')
  const [liveLoadout, commitLoadout] = useState(() => readRendererPersistence().standardLoadout)
  const setup = useSetupDraft({
    constraints: liveConstraints,
    presets: savedPresets,
    mode: liveMode,
    chain: liveChainMode,
    loadout: liveLoadout,
    preset: livePresetId,
  })
  const [constraints, onConstraintsChange] = setup.field('constraints', (update) =>
    commitConstraints((current) => (typeof update === 'function' ? update(current) : update)),
  )
  const [userPresets, setUserPresets] = setup.field('presets', savePresets)
  const [constraintMode, setConstraintMode] = setup.field('mode', commitMode)
  const [chainMode, setChainMode] = setup.field('chain', commitChainMode)
  const [loadout, setLoadout] = setup.field('loadout', commitLoadout)
  const showChainHistory = Boolean(setup.draft && chainMode)
  const [selectedPresetId, setSelectedPresetId] = setup.field('preset', commitPresetId)
  const onMessage = setup.draft ? setup.setNotice : reportMessage
  const advancedConstraints = constraintMode === 'advanced' || !squadBoundsAreSimple(constraints)
  const [presetNameDialog, setPresetNameDialog] = useState<{
    mode: 'save' | 'duplicate' | 'rename'
    initialValue: string
  } | null>(null)
  return {
    advancedConstraints,
    chainMode,
    loadout,
    setLoadout,
    liveLoadout,
    commitLoadout,
    commitMode,
    commitPresetId,
    constraintMode,
    constraints,
    onConstraintsChange,
    onMessage,
    presetNameDialog,
    selectedPresetId,
    setChainMode,
    setConstraintMode,
    setPresetNameDialog,
    setSelectedPresetId,
    setUserPresets,
    setup,
    showChainHistory,
    userPresets,
  }
}
