import { useMemo } from 'react'

import {
  squadBoundsAreSimple,
  toSimpleSquadBounds,
} from '../../../components/constraints/squadConstraintModes'

import {
  cloneSlotConstraint,
  createEmptySlotConstraint,
  createEmptySlotConstraints,
  numericConstraintIsDefault,
  rarityGroupDefinitions,
  rarityGroupKeys,
  resolveNumericConstraint,
  slotConstraintIsEmpty,
  type NumericConstraint,
  type RandomizerConstraints,
  type SlotConstraint,
} from '../../../../../shared/squad/constraints'
import {
  BUILT_IN_SQUAD_PRESETS,
  applySquadConfiguration,
  cloneSquadConfiguration,
  createNoConstraintConfiguration,
  createUserPreset,
  squadConfigurationEquals,
  squadConfigurationFromConstraints,
  type SquadPreset,
} from '../../../../../shared/squad/presets'
import { operatorClasses, operatorRarities } from '../../../../../shared/operators/operator'

import { BOUND_WARNING_KEY, PRESET_WARNING_KEY, numericSummary } from './StandardSupport'

type Dependencies = {
  chain: import('./StandardSupport').ChainSession | null
  confirmAction: ReturnType<typeof import('../../../app/AppDialogs').useAppDialogs>['confirmAction']
  constraints: import('../../../../../shared/squad/constraints').RandomizerConstraints
  dataset: import('../../../../../shared/operators/operator').OperatorDataset | null
  onConstraintsChange: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/squad/constraints').RandomizerConstraints>
  >
  onError: React.Dispatch<React.SetStateAction<string | null>>
  onMessage: (message: string) => void
  presetNameDialog: { mode: 'save' | 'duplicate' | 'rename'; initialValue: string } | null
  resetGeneratedSquad: () => void
  selectedPresetId: string
  setConstraintMode: React.Dispatch<React.SetStateAction<'simple' | 'advanced'>>
  setEditingSlot: React.Dispatch<React.SetStateAction<number | null>>
  setPresetNameDialog: React.Dispatch<
    React.SetStateAction<{ mode: 'save' | 'duplicate' | 'rename'; initialValue: string } | null>
  >
  setSelectedPresetId: React.Dispatch<React.SetStateAction<string>>
  setUserPresets: React.Dispatch<
    React.SetStateAction<import('../../../../../shared/squad/presets').StoredSquadPreset[]>
  >
  squad: import('../../../../../shared/operators/operator').Operator[]
  userPresets: import('../../../../../shared/squad/presets').StoredSquadPreset[]
}
export default function useStandardPresets({
  chain,
  confirmAction,
  constraints,
  dataset,
  onConstraintsChange,
  onError,
  onMessage,
  presetNameDialog,
  resetGeneratedSquad,
  selectedPresetId,
  setConstraintMode,
  setEditingSlot,
  setPresetNameDialog,
  setSelectedPresetId,
  setUserPresets,
  squad,
  userPresets,
}: Dependencies) {
  const currentSquadConfiguration = useMemo(
    () => squadConfigurationFromConstraints(constraints),
    [constraints],
  )
  const allPresets = useMemo<SquadPreset[]>(
    () => [...BUILT_IN_SQUAD_PRESETS, ...userPresets],
    [userPresets],
  )
  const selectedPreset = useMemo(
    () => allPresets.find((preset) => preset.id === selectedPresetId),
    [allPresets, selectedPresetId],
  )
  const presetIsDirty = useMemo(
    () =>
      !selectedPreset ||
      !squadConfigurationEquals(currentSquadConfiguration, selectedPreset.configuration),
    [currentSquadConfiguration, selectedPreset],
  )
  const resetConfiguration = useMemo(
    () =>
      selectedPreset
        ? cloneSquadConfiguration(selectedPreset.configuration)
        : createNoConstraintConfiguration(constraints.squadSize),
    [constraints.squadSize, selectedPreset],
  )
  const canResetConstraints =
    squad.length === 0 && !squadConfigurationEquals(currentSquadConfiguration, resetConfiguration)

  const markCustom = (): void => {
    if (!selectedPreset) setSelectedPresetId('custom')
  }
  const changeSquadSize = (squadSize: number): void => {
    if (squad.length > 0) return
    onConstraintsChange((current) => ({
      ...current,
      squadSize,
      slots: current.slots.map((slot, index) =>
        index < squadSize ? cloneSlotConstraint(slot) : createEmptySlotConstraint(),
      ),
    }))
    setEditingSlot((current) => (current !== null && current >= squadSize ? null : current))
    markCustom()
  }
  const saveSlotConstraint = (slotIndex: number, value: SlotConstraint): void => {
    onConstraintsChange((current) => {
      const nextSlots = current.slots.map(cloneSlotConstraint)
      nextSlots[slotIndex] = cloneSlotConstraint(value)
      return { ...current, slots: nextSlots }
    })
    setEditingSlot(null)
    markCustom()
    onError(null)
  }
  const resetSlotConstraint = (slotIndex: number): void => {
    onConstraintsChange((current) => {
      const nextSlots = current.slots.map(cloneSlotConstraint)
      nextSlots[slotIndex] = createEmptySlotConstraint()
      return { ...current, slots: nextSlots }
    })
    setEditingSlot((current) => (current === slotIndex ? null : current))
    markCustom()
    onError(null)
    onMessage(`Squad slot ${slotIndex + 1} constraint reset.`)
  }

  const currentConstraintSummary = useMemo(() => {
    const items: string[] = []
    for (const rarity of [...operatorRarities].reverse()) {
      const summary = numericSummary(`${rarity}★`, constraints.rarity[rarity])
      if (summary) items.push(summary)
    }
    for (const group of rarityGroupKeys) {
      const summary = numericSummary(
        rarityGroupDefinitions[group].label,
        constraints.rarityGroups[group],
      )
      if (summary) items.push(summary)
    }
    for (const operatorClass of operatorClasses) {
      const summary = numericSummary(
        dataset?.classLabels?.[operatorClass] ?? operatorClass,
        constraints.class[operatorClass],
      )
      if (summary) items.push(summary)
    }
    return items
  }, [constraints.class, constraints.rarity, constraints.rarityGroups, dataset])

  const resetConstraints = (): void => {
    if (!canResetConstraints) return
    onConstraintsChange((current) => applySquadConfiguration(current, resetConfiguration))

    setEditingSlot(null)
    if (!selectedPreset) setSelectedPresetId('custom')
    onMessage(
      selectedPreset
        ? `Constraints reset to preset “${selectedPreset.name}”.`
        : 'Custom constraints reset to a blank slate. Global Filter settings were preserved.',
    )
  }
  const clearSquad = async (): Promise<void> => {
    if (
      chain &&
      !(await confirmAction({
        title: 'Clear Chain Mode progress?',
        message: 'This will clear your current squad, Keep selections and exhausted operator list.',
        confirmLabel: 'Clear',
      }))
    )
      return
    resetGeneratedSquad()
    onError(null)
    onMessage('Squad cleared. Slot constraints are ready to edit.')
  }
  const applyBoundChange = async (
    label: string,
    update: (current: RandomizerConstraints) => RandomizerConstraints,
  ): Promise<void> => {
    if (
      constraints.slots.some((slot) => !slotConstraintIsEmpty(slot)) &&
      !(await confirmAction({
        preferenceKey: BOUND_WARNING_KEY,
        title: 'Apply bound change?',
        message: `Changing the ${label} squad bound will reset every slot constraint and clear the generated squad.`,
        confirmLabel: 'Apply & Reset',
      }))
    )
      return
    onConstraintsChange((current) => ({
      ...update(current),
      slots: createEmptySlotConstraints(),
    }))
    markCustom()
    onMessage(`${label} bound saved. Slot constraints were reset.`)
  }
  const saveBound = <K extends 'rarity' | 'rarityGroups' | 'class'>(
    field: K,
    key: keyof RandomizerConstraints[K],
    label: string,
    next: NumericConstraint,
  ): void => {
    const current = resolveNumericConstraint(
      constraints[field][key] as NumericConstraint | undefined,
    )
    if (current.min === next.min && current.max === next.max) return
    void applyBoundChange(label, (state) => {
      const bounds = { ...state[field] }
      if (numericConstraintIsDefault(next)) delete bounds[key]
      else Object.assign(bounds, { [key]: { ...next } })
      return { ...state, [field]: bounds }
    })
  }
  const changeConstraintMode = async (mode: 'simple' | 'advanced'): Promise<void> => {
    if (mode === 'advanced' || squadBoundsAreSimple(constraints)) {
      setConstraintMode(mode)
      return
    }
    if (
      !(await confirmAction({
        title: 'Switch to Simple mode?',
        message:
          'This keeps excluded rarities and classes, clears numeric and aggregate limits, and resets slot constraints.',
        confirmLabel: 'Switch to Simple',
      }))
    )
      return
    onConstraintsChange((current) => ({
      ...toSimpleSquadBounds(current),
      slots: createEmptySlotConstraints(),
    }))
    markCustom()
    setConstraintMode('simple')
    onMessage(
      'Simple mode enabled. Numeric limits cleared; excluded rarities and classes were kept.',
    )
  }
  const applyPreset = async (preset: SquadPreset): Promise<void> => {
    const apply = (): void => {
      onConstraintsChange((current) => applySquadConfiguration(current, preset.configuration))
      setSelectedPresetId(preset.id)
      onMessage(`Applied squad preset “${preset.name}”.`)
    }
    if (squadConfigurationEquals(currentSquadConfiguration, preset.configuration)) {
      setSelectedPresetId(preset.id)
      return
    }
    if (
      !squadConfigurationEquals(currentSquadConfiguration, BUILT_IN_SQUAD_PRESETS[0].configuration)
    ) {
      if (
        await confirmAction({
          preferenceKey: PRESET_WARNING_KEY,
          title: `Apply “${preset.name}”?`,
          message:
            'This will replace the current squad size, composition bounds, and per-slot constraints. Operator eligibility filters will be preserved.',
          confirmLabel: 'Apply Preset',
        })
      )
        apply()
    } else apply()
  }
  const saveAsPreset = (): void => {
    setPresetNameDialog({ mode: 'save', initialValue: '' })
  }
  const updateSelectedPreset = (): void => {
    if (!selectedPreset || selectedPreset.builtIn) return
    setUserPresets((current) =>
      current.map((preset) =>
        preset.id === selectedPreset.id
          ? {
              ...preset,
              configuration: cloneSquadConfiguration(currentSquadConfiguration),
            }
          : preset,
      ),
    )
    onMessage(`Updated squad preset “${selectedPreset.name}”.`)
  }
  const renameSelectedPreset = (): void => {
    if (!selectedPreset || selectedPreset.builtIn) return
    setPresetNameDialog({ mode: 'rename', initialValue: selectedPreset.name })
  }
  const duplicateSelectedPreset = (): void => {
    if (!selectedPreset) return
    setPresetNameDialog({
      mode: 'duplicate',
      initialValue: `${selectedPreset.name} copy`,
    })
  }
  const confirmPresetName = (name: string): void => {
    const action = presetNameDialog
    if (!action) return
    setPresetNameDialog(null)
    if (action.mode === 'rename') {
      if (!selectedPreset || selectedPreset.builtIn) return
      setUserPresets((current) =>
        current.map((preset) => (preset.id === selectedPreset.id ? { ...preset, name } : preset)),
      )
      onMessage(`Renamed squad preset to “${name}”.`)
      return
    }
    const preset = createUserPreset(name, currentSquadConfiguration)
    setUserPresets((current) => [...current, preset])
    setSelectedPresetId(preset.id)
    onMessage(
      action.mode === 'duplicate'
        ? `Duplicated squad preset as “${preset.name}”.`
        : `Saved squad preset “${preset.name}”.`,
    )
  }
  const deleteSelectedPreset = async (): Promise<void> => {
    if (
      !selectedPreset ||
      selectedPreset.builtIn ||
      !(await confirmAction({
        title: 'Delete squad preset?',
        message: `Remove “${selectedPreset.name}” from your saved presets.`,
        confirmLabel: 'Delete',
      }))
    )
      return
    setUserPresets((current) => current.filter((preset) => preset.id !== selectedPreset.id))
    setSelectedPresetId('custom')
    onMessage(`Deleted squad preset “${selectedPreset.name}”.`)
  }
  return {
    allPresets,
    applyPreset,
    canResetConstraints,
    changeConstraintMode,
    changeSquadSize,
    clearSquad,
    confirmPresetName,
    currentConstraintSummary,
    currentSquadConfiguration,
    deleteSelectedPreset,
    duplicateSelectedPreset,
    presetIsDirty,
    renameSelectedPreset,
    resetConstraints,
    resetSlotConstraint,
    saveAsPreset,
    saveBound,
    saveSlotConstraint,
    selectedPreset,
    updateSelectedPreset,
  }
}
