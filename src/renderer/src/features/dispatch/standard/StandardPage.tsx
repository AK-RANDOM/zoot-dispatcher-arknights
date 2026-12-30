import { ActionError, useActionError } from '../../../components/common/ActionError'
import { useSetupDraft } from '../draft/useSetupDraft'
import DispatchSetupPanel from '../../../components/dispatch/DispatchSetupPanel'
import KeepToggle from '../../../components/dispatch/KeepToggle'
import { useAppDialogs } from '../../../app/AppDialogs'
import {
  useCallback,
  useId,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import SquadValidationBox from '../../../components/dispatch/SquadValidationBox'
import GarrisonDispatchRibbon from '../garrison/GarrisonDispatchRibbon'
import type { GarrisonDispatchControls } from '../garrison/garrisonDispatch'
import BoundPill from '../../../components/common/BoundPill'
import SimpleSquadConstraints from '../../../components/constraints/SimpleSquadConstraints'
import {
  squadBoundsAreSimple,
  toSimpleSquadBounds,
} from '../../../components/constraints/squadConstraintModes'
import ClassIcon from '../../../components/common/ClassIcon'
import LockedSlotCard, {
  lockedSlotPresentation,
} from '../../../components/operators/LockedSlotCard'
import OperatorCard from '../../../components/operators/OperatorCard'
import OperatorPadlock from '../../../components/operators/OperatorPadlock'
import RandomOperatorCard from '../../../components/operators/RandomOperatorCard'
import UnavailableOperatorCard from '../../../components/operators/UnavailableOperatorCard'
import SquadConstraintEditor from '../../../components/constraints/SquadConstraintEditor'
import SlotClassConstraintIndicator from '../../../components/constraints/SlotClassConstraintIndicator'
import TextInputDialog from '../../../components/common/TextInputDialog'
import {
  comparePoolGroups,
  comparePoolOperators,
  groupLabel,
} from '../../../components/pool/PoolPanelPresentation'
import PoolSortControls from '../../../components/pool/PoolSortControls'
import { useImportedArknightsAccount } from '../../../persistence/arknightsAccountState'
import CurateOperatorList from '../../operators/curate/CurateOperatorList'
import SquadShareButton from '../../../components/sharing/SquadShareButton'
import ClearSquadButton from '../../../components/dispatch/ClearSquadButton'
import { StandardSquadHistoryRecorder } from '../../history/standardSquadHistory'
import {
  createHistoryContext,
  historyClone,
  type HistoryContext,
} from '../../../../../shared/history/squadHistory'
import type { OperatorPreferences } from '../../../../../shared/operators/operatorPool'
import useOverflowScroll from '../../../hooks/useOverflowScroll'
import { checkStandardRerolls } from './standardRerollChecks'
import {
  useStandardSquadCheck,
  useStandardSquadWorker,
  type StandardSquadRequest,
} from './useStandardSquadWorker'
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
  type StoredSquadPreset,
} from '../../../../../shared/squad/presets'
import {
  operatorClasses,
  operatorRarities,
  type Operator,
  type OperatorDataset,
} from '../../../../../shared/operator'
import {
  filterEligibleOperators,
  generateSquad,
  rollSquadReroll,
  validateConstraints,
  type ConstraintValidationResult,
} from '../../../../../shared/squad/randomizer'
import { saveSquadHistoryEntry } from '../../../persistence/rendererPersistence'

const slots = Array.from({ length: 12 }, (_, index) => index + 1)
const BOUND_WARNING_KEY = 'arknights-randomizer:dismiss-bound-reset-warning'
const PRESET_WARNING_KEY = 'arknights-randomizer:dismiss-preset-replace-warning'

interface ChainSession {
  pool: Operator[]
  constraints: RandomizerConstraints
  exhausted: Operator[]
  historyContext: HistoryContext
}

function numericSummary(label: string, constraint: NumericConstraint | undefined): string | null {
  const resolved = resolveNumericConstraint(constraint)
  if (numericConstraintIsDefault(resolved)) return null
  if (resolved.min === 0 && resolved.max === 0) return `No ${label}`
  if (resolved.min === resolved.max) return `Exactly ${resolved.min} ${label}`
  if (resolved.min > 0 && resolved.max === 12) return `At least ${resolved.min} ${label}`
  if (resolved.min === 0 && resolved.max < 12) return `At most ${resolved.max} ${label}`
  return `${resolved.min}–${resolved.max} ${label}`
}

function BatchRerollWarning({ reason }: { reason: string }): React.JSX.Element {
  const { viewportRef, textRef } = useOverflowScroll<HTMLSpanElement>(reason)

  return (
    <>
      <span
        className="draft-operator-price draft-operator-price--cost"
        role="img"
        aria-label="Batch reroll blocked"
      >
        <span className="standard-squad-reroll-warning" aria-hidden="true">
          !
        </span>
      </span>
      <span className="standard-squad-reroll-reason" title={reason}>
        <span className="standard-squad-reroll-reason-viewport" ref={viewportRef}>
          <span className="standard-squad-reroll-reason-text" ref={textRef}>
            {reason}
          </span>
        </span>
      </span>
    </>
  )
}

export default function StandardPage({
  userPresets: savedPresets,
  setUserPresets: savePresets,
  dataset,
  constraints: liveConstraints,
  finalOperatorPool,
  resetRevision,
  historyPreferences,
  dataPackageId,
  onConstraintsChange: commitConstraints,
  onMessage: reportMessage,

  garrisonDispatch,
}: {
  userPresets: StoredSquadPreset[]
  setUserPresets: Dispatch<SetStateAction<StoredSquadPreset[]>>
  dataset: OperatorDataset | null
  constraints: RandomizerConstraints
  finalOperatorPool: Operator[]
  resetRevision: number
  historyPreferences: OperatorPreferences
  dataPackageId?: string
  onConstraintsChange: (update: (current: RandomizerConstraints) => RandomizerConstraints) => void
  onMessage: (message: string) => void

  garrisonDispatch?: GarrisonDispatchControls
}): React.JSX.Element {
  const { confirmAction, showNotice } = useAppDialogs()
  const [actionError, onError] = useActionError()
  const filtersRef = useRef<HTMLDivElement>(null)
  const history = useRef<StandardSquadHistoryRecorder | null>(null)
  if (!history.current) history.current = new StandardSquadHistoryRecorder(saveSquadHistoryEntry)
  const [squad, setSquad] = useState<Operator[]>([])
  const [generatedAt, setGeneratedAt] = useState<Date | null>(null)
  const [keptSlots, setKeptSlots] = useState<number[]>([])
  const [liveChainMode, commitChainMode] = useState(false)
  const modeGroupId = useId()
  const [chainPoolView, setChainPoolView] = useState<'available' | 'exhausted'>('exhausted')
  const [chainPoolSort, setChainPoolSort] = useState('default')
  const [selectedChainPoolGroup, setChainPoolGroup] = useState('rarity')
  const importedAccount = useImportedArknightsAccount()
  const chainPoolGroup =
    selectedChainPoolGroup === 'accountState' && !importedAccount ? 'none' : selectedChainPoolGroup
  const [chain, setChain] = useState<ChainSession | null>(null)
  const [editingSlot, setEditingSlot] = useState<number | null>(null)
  const [liveMode, commitMode] = useState<'simple' | 'advanced'>(() =>
    squadBoundsAreSimple(liveConstraints) ? 'simple' : 'advanced',
  )
  const [livePresetId, commitPresetId] = useState('builtin:none')
  const setup = useSetupDraft({
    constraints: liveConstraints,
    presets: savedPresets,
    mode: liveMode,
    chain: liveChainMode,
    preset: livePresetId,
  })
  const [constraints, onConstraintsChange] = setup.field('constraints', (update) =>
    commitConstraints((current) => (typeof update === 'function' ? update(current) : update)),
  )
  const [userPresets, setUserPresets] = setup.field('presets', savePresets)
  const [constraintMode, setConstraintMode] = setup.field('mode', commitMode)
  const [chainMode, setChainMode] = setup.field('chain', commitChainMode)
  const showChainHistory = Boolean(setup.draft && chainMode)
  const [selectedPresetId, setSelectedPresetId] = setup.field('preset', commitPresetId)
  const onMessage = setup.draft ? setup.setNotice : reportMessage
  const advancedConstraints = constraintMode === 'advanced' || !squadBoundsAreSimple(constraints)
  const [presetNameDialog, setPresetNameDialog] = useState<{
    mode: 'save' | 'duplicate' | 'rename'
    initialValue: string
  } | null>(null)
  const resetGeneratedSquad = useCallback((): void => {
    history.current!.clear()
    setSquad([])
    setKeptSlots([])
    setChain(null)
  }, [])
  const lastResetRevision = useRef(resetRevision)
  const runWorker = useStandardSquadWorker()
  const [rolling, setRolling] = useState(false)
  const activeRoll = useRef<(() => void) | null>(null)
  useEffect(
    () => () => {
      if (!activeRoll.current) return
      activeRoll.current()
      activeRoll.current = null
      setRolling(false)
    },
    [constraints, finalOperatorPool, resetRevision],
  )
  const chainValidationRequest = useMemo<StandardSquadRequest | null>(
    () =>
      chainMode && !chain && dataset
        ? { type: 'validate', constraints, pool: finalOperatorPool }
        : null,
    [chainMode, chain, dataset, constraints, finalOperatorPool],
  )
  const chainValidation = useStandardSquadCheck<ConstraintValidationResult>(
    chainValidationRequest,
    runWorker,
  )

  useEffect(() => {
    if (!dataset || chain) return
    const byId = new Map(dataset.operators.map((operator) => [operator.id, operator]))
    setSquad((current) => current.map((operator) => byId.get(operator.id) ?? operator))
  }, [chain, dataset])
  useEffect(() => {
    if (lastResetRevision.current === resetRevision) return
    lastResetRevision.current = resetRevision
    if (chain) return
    resetGeneratedSquad()
    setEditingSlot(null)
  }, [chain, resetRevision, resetGeneratedSquad])

  const validation = useMemo(() => {
    if (chain) return { valid: true, errors: [] }
    if (chainMode)
      return (
        chainValidation?.result ?? {
          valid: false,
          errors: chainValidation?.error ? [chainValidation.error] : [],
        }
      )
    return dataset
      ? validateConstraints(constraints, finalOperatorPool)
      : { valid: false, errors: [] }
  }, [chain, chainMode, chainValidation, constraints, dataset, finalOperatorPool])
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
  const rerollInput = useMemo(() => {
    const current = chain
      ? applySquadConfiguration(chain.constraints, currentSquadConfiguration)
      : constraints
    if (!dataset || squad.length !== current.squadSize) return null
    return {
      current,
      squad,
      pool: chain?.pool ?? finalOperatorPool,
      exhausted: chain?.exhausted ?? [],
      keptSlots,
      chainMode: Boolean(chain),
    }
  }, [chain, constraints, currentSquadConfiguration, dataset, finalOperatorPool, keptSlots, squad])
  const rerollRequest = useMemo<StandardSquadRequest | null>(
    () => (rerollInput?.chainMode ? { type: 'check', input: rerollInput } : null),
    [rerollInput],
  )
  const chainRerolls = useStandardSquadCheck<ReturnType<typeof checkStandardRerolls>>(
    rerollRequest,
    runWorker,
  )
  const rerolls = useMemo(
    () =>
      rerollRequest ? chainRerolls?.result : rerollInput ? checkStandardRerolls(rerollInput) : null,
    [rerollRequest, chainRerolls, rerollInput],
  )
  const checkingRerolls = Boolean(rerollRequest && !chainRerolls)
  const checkingInitial = Boolean(chainValidationRequest && !chainValidation)
  const useBatchReroll = Boolean(chain) || keptSlots.length > 0
  const keepableSlots = squad.flatMap((_, index) =>
    index < constraints.squadSize && !constraints.slots[index]?.operatorId ? [index] : [],
  )
  const allKept =
    keepableSlots.length > 0 && keepableSlots.every((index) => keptSlots.includes(index))
  const rerollableCount = keepableSlots.filter((index) => !keptSlots.includes(index)).length
  const batchRerollLabel =
    rerollableCount === squad.length
      ? 'Reroll All'
      : `Reroll ${rerollableCount} ${rerollableCount === 1 ? 'Slot' : 'Slots'}`
  const chainInitialPool =
    chainMode && !chain ? filterEligibleOperators(finalOperatorPool, constraints) : []
  const availableChainOperators = useMemo(() => {
    if (!chain) return chainInitialPool
    const used = new Set([...squad, ...chain.exhausted].map(({ id }) => id))
    return chain.pool.filter(({ id }) => !used.has(id))
  }, [chain, chainInitialPool, squad])
  const chainPoolSize = chain?.pool.length ?? chainInitialPool.length
  const showingExhausted = chainPoolView === 'exhausted'
  const displayedChainOperators = showingExhausted
    ? (chain?.exhausted ?? [])
    : availableChainOperators
  const chainOperatorGroups = useMemo(() => {
    if (!dataset || !showChainHistory) return []
    const poolConstraints = chain?.constraints ?? constraints
    const groups = new Map<string, Operator[]>()
    for (const operator of displayedChainOperators) {
      const label = groupLabel(operator, chainPoolGroup, dataset, poolConstraints, importedAccount)
      const members = groups.get(label)
      if (members) members.push(operator)
      else groups.set(label, [operator])
    }
    const entries = [...groups]
    for (const [, members] of entries) {
      members.sort((left, right) =>
        comparePoolOperators(left, right, chainPoolSort, poolConstraints),
      )
    }
    const direction = chainPoolGroup === 'rarity' ? 'desc' : 'asc'
    return entries.sort((left, right) =>
      comparePoolGroups(left, right, chainPoolGroup, poolConstraints, direction),
    )
  }, [
    dataset,
    showChainHistory,
    chain,
    constraints,
    displayedChainOperators,
    chainPoolGroup,
    chainPoolSort,
    importedAccount,
  ])

  const applySetup = async (): Promise<boolean> => {
    const pendingBound = filtersRef.current?.querySelector('.bound-popover')
    if (pendingBound) {
      pendingBound.scrollIntoView({ block: 'nearest' })
      showNotice({
        title: 'Finish editing the bound',
        message: 'Save or cancel the open bound before applying the squad setup.',
      })
      return false
    }
    const reset =
      liveChainMode !== chainMode ||
      !squadConfigurationEquals(
        squadConfigurationFromConstraints(liveConstraints),
        currentSquadConfiguration,
      )
    if (
      reset &&
      squad.length &&
      !(await confirmAction({
        title: 'Clear current squad?',
        message:
          'Applying these changes clears the current squad, Keep selections and any exhausted operators.',
        confirmLabel: 'Apply & Clear',
      }))
    )
      return false
    if (reset) resetGeneratedSquad()
    if (constraints !== liveConstraints)
      commitConstraints((current) => applySquadConfiguration(current, currentSquadConfiguration))
    if (userPresets !== savedPresets) savePresets(userPresets)
    commitMode(constraintMode)
    commitChainMode(chainMode)
    commitPresetId(selectedPresetId)
    setup.onCancel()
    onError(null)
    reportMessage(setup.notice || 'Standard setup applied.')
    return true
  }

  const historyContext = (): HistoryContext =>
    createHistoryContext(dataset!, historyPreferences, __APP_VERSION__, dataPackageId)

  const rerollSquad = (slotIndex?: number): void => {
    if (!rerolls || activeRoll.current) return
    const plan = slotIndex === undefined ? rerolls.batch : rerolls.bySlot[slotIndex]
    if (!plan) return
    const targets = slotIndex === undefined ? rerolls.rerollableSlots : [slotIndex]
    if (!rerollInput || !dataset) return
    // Record real user constraints, not the planner's synthetic locks for retained slots.
    const snapshot = historyClone({
      constraints: rerollInput.current,
      keptSlots,
      context: chain?.historyContext ?? historyContext(),
      eligibleOperatorIds: filterEligibleOperators(rerollInput.pool, rerollInput.current).map(
        (op) => op.id,
      ),
      setupName: presetIsDirty ? 'Custom' : (selectedPreset?.name ?? 'Custom'),
      chain: {
        enabled: Boolean(chain),
        exhaustedOperatorIds: chain
          ? [...chain.exhausted, ...targets.map((index) => squad[index])].map((op) => op.id)
          : [],
      },
    })
    onError(null)
    const apply = (next: Operator[]): void => {
      setSquad(next)
      setGeneratedAt(new Date())
      if (!garrisonDispatch) history.current!.capture({ ...snapshot, members: next }, 'reroll')
      if (chain) {
        const outgoing = targets.map((index) => squad[index])
        setChain({ ...chain, exhausted: [...chain.exhausted, ...outgoing] })
      }
      onMessage(
        targets.length === 1
          ? `Rerolled slot ${targets[0] + 1}.`
          : `Rerolled ${targets.length} slots.`,
      )
    }
    if (chain) {
      startChainRoll({ type: 'reroll', plan }, apply)
      return
    }
    try {
      apply(rollSquadReroll(plan))
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const randomize = (): void => {
    if (!dataset || activeRoll.current) return
    onError(null)
    if (!validation.valid) {
      onError(validation.errors.join(' '))
      return
    }
    const snapshot = historyClone({
      constraints,
      context: historyContext(),
      keptSlots: [],
      eligibleOperatorIds: filterEligibleOperators(finalOperatorPool, constraints).map(
        (op) => op.id,
      ),
      setupName: presetIsDirty ? 'Custom' : (selectedPreset?.name ?? 'Custom'),
      chain: { enabled: chainMode, exhaustedOperatorIds: [] as string[] },
    })
    const apply = (next: Operator[]): void => {
      setSquad(next)
      setGeneratedAt(new Date())
      if (!garrisonDispatch) history.current!.capture({ ...snapshot, members: next }, 'generate')
      if (chainMode)
        setChain({
          pool: chainInitialPool,
          constraints,
          exhausted: [],
          historyContext: snapshot.context,
        })
      onMessage(`Generated a squad of ${constraints.squadSize} operators.`)
    }
    if (chainMode) {
      startChainRoll({ type: 'initial', pool: finalOperatorPool, constraints }, apply)
      return
    }
    try {
      apply(generateSquad(finalOperatorPool, constraints))
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  function startChainRoll(request: StandardSquadRequest, apply: (next: Operator[]) => void): void {
    setRolling(true)
    activeRoll.current = runWorker(
      request,
      (result) => {
        activeRoll.current = null
        setRolling(false)
        apply(result as Operator[])
      },
      (error) => {
        activeRoll.current = null
        setRolling(false)
        onError(error)
      },
    )
  }

  return (
    <>
      {garrisonDispatch && (
        <GarrisonDispatchRibbon
          controls={garrisonDispatch}
          operatorIds={squad.map((operator) => operator.id)}
          ready={!rolling && squad.length > 0 && squad.length === constraints.squadSize}
          hint={rolling ? 'Generating squad…' : 'Generate a squad'}
        />
      )}
      <section className="panel squad-panel standard-squad-panel" aria-labelledby="squad-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">GET SQUAD • STANDARD</p>
            <h2 id="squad-heading">Standard squad</h2>
          </div>
        </div>

        <DispatchSetupPanel
          mode="standard"
          extraTabs={[
            {
              label: 'Chain Mode',
              content: (
                <section
                  className="standard-setup-section standard-setup-section--chain"
                  aria-label="Chain Mode"
                >
                  <div>
                    <label className="dispatch-setup__checkbox">
                      <input
                        type="checkbox"
                        aria-describedby={modeGroupId + '-chain-description'}
                        checked={chainMode}
                        disabled={rolling}
                        onChange={(event) => setChainMode(event.target.checked)}
                      />
                      <span>Chain Mode</span>
                    </label>

                    <p id={modeGroupId + '-chain-description'}>
                      Operators you reroll stay out of the pool for the rest of the session.
                    </p>
                  </div>
                  {showChainHistory && (
                    <section className="chain-history" aria-label="Chain history">
                      <div className="chain-pool-toolbar">
                        <div
                          className="draft-status-main chain-pool-views"
                          role="group"
                          aria-label="Operator Pool view"
                        >
                          <div className="draft-status-item">
                            <span>Pool</span>
                            <strong>{chainPoolSize}</strong>
                          </div>
                          <button
                            type="button"
                            className="draft-status-item"
                            aria-pressed={chainPoolView === 'exhausted'}
                            onClick={() => setChainPoolView('exhausted')}
                          >
                            <span>Exhausted</span>
                            <strong>{chain?.exhausted.length ?? 0}</strong>
                          </button>
                          <button
                            type="button"
                            className="draft-status-item"
                            aria-pressed={chainPoolView === 'available'}
                            onClick={() => setChainPoolView('available')}
                          >
                            <span>Available</span>
                            <strong>{availableChainOperators.length}</strong>
                          </button>
                        </div>
                        <div className="chain-pool-sort">
                          <PoolSortControls
                            hasAccount={Boolean(importedAccount)}
                            operatorSort={chainPoolSort}
                            groupBy={chainPoolGroup}
                            onSortChange={setChainPoolSort}
                            onGroupChange={setChainPoolGroup}
                          />
                        </div>
                      </div>

                      <CurateOperatorList
                        key={chainPoolView}
                        label={showingExhausted ? 'Exhausted operators' : 'Available operators'}
                        groups={chainOperatorGroups.map(([label, operators]) => ({
                          label: chainPoolGroup === 'none' ? undefined : label,
                          rarity: chainPoolGroup === 'rarity' ? operators[0].rarity : undefined,
                          operators,
                        }))}
                        empty={
                          showingExhausted
                            ? 'No exhausted operators yet.'
                            : 'No operators available to draw.'
                        }
                        hint={
                          showingExhausted
                            ? undefined
                            : 'Slot requirements and squad composition rules still apply.'
                        }
                      />
                    </section>
                  )}
                </section>
              ),
            },
          ]}
          setup={{
            onOpen: setup.onOpen,
            onCancel: setup.onCancel,
            onApply: applySetup,
            disabled: rolling,
          }}
          summary={{
            heading: presetIsDirty ? 'Custom' : (selectedPreset?.name ?? 'Custom'),
            detail: `${currentConstraintSummary.length} constraints · Chain Mode ${chainMode ? 'on' : 'off'}`,
          }}
          headingAction={
            <KeepToggle
              target="All"
              kept={allKept}
              disabled={rolling || squad.length === 0 || keepableSlots.length === 0}
              onClick={() => setKeptSlots(allKept ? [] : keepableSlots)}
            />
          }
          secondaryActions={
            <ClearSquadButton disabled={rolling || squad.length === 0} onClick={clearSquad} />
          }
          actions={
            <div className="mode-primary-actions">
              <button
                className="randomize-button"
                type="button"
                disabled={
                  rolling || (useBatchReroll ? !rerolls?.batch : !dataset || !validation.valid)
                }
                title={
                  checkingRerolls || checkingInitial
                    ? 'Checking squad…'
                    : useBatchReroll && !rerolls?.batch
                      ? 'No eligible replacements for the remaining slots'
                      : undefined
                }
                onClick={useBatchReroll ? () => rerollSquad() : randomize}
              >
                {rolling
                  ? 'Rolling…'
                  : checkingRerolls || checkingInitial
                    ? 'Checking…'
                    : useBatchReroll
                      ? batchRerollLabel
                      : 'Randomize'}
              </button>
              <SquadShareButton
                result={
                  generatedAt && squad.length === constraints.squadSize
                    ? { mode: 'Standard Mode', generatedAt, members: squad }
                    : null
                }
              />
            </div>
          }
        >
          <div className="preset-toolbar" aria-busy={rolling || checkingInitial || checkingRerolls}>
            <label className="preset-select">
              <span>Preset</span>
              <select
                aria-label="Squad preset"
                disabled={rolling}
                value={presetIsDirty ? 'custom' : selectedPresetId}
                onChange={(event) => {
                  const id = event.target.value
                  if (id === 'custom') {
                    setSelectedPresetId('custom')
                    return
                  }
                  const preset = allPresets.find((candidate) => candidate.id === id)
                  if (preset) applyPreset(preset)
                }}
              >
                <option value="custom">Custom</option>
                <optgroup label="Built-in">
                  {BUILT_IN_SQUAD_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                    </option>
                  ))}
                </optgroup>
                {userPresets.length > 0 && (
                  <optgroup label="Saved">
                    {userPresets.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
            <div className="preset-actions">
              <button
                type="button"
                className="secondary-button mode-icon-button"
                aria-label="Save as preset"
                title="Save as preset"
                onClick={saveAsPreset}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z" />
                  <path d="M7 3v6h10V3M7 21v-8h10v8" />
                </svg>
              </button>
              {selectedPreset && (
                <button
                  type="button"
                  className="secondary-button mode-icon-button"
                  aria-label="Duplicate preset"
                  title="Duplicate preset"
                  onClick={duplicateSelectedPreset}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="8" y="8" width="12" height="12" rx="2" />
                    <path d="M16 8V4H4v12h4" />
                  </svg>
                </button>
              )}
            </div>
            {selectedPreset && !selectedPreset.builtIn && (
              <div className="preset-actions">
                <button type="button" className="secondary-button" onClick={updateSelectedPreset}>
                  Update
                </button>
                <button type="button" className="secondary-button" onClick={renameSelectedPreset}>
                  Rename
                </button>
                <button type="button" className="secondary-button" onClick={deleteSelectedPreset}>
                  Delete
                </button>
              </div>
            )}
          </div>

          <div className="squad-size-control">
            <div className="squad-size-slider-row">
              <span>Squad Size</span>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={constraints.squadSize}
                disabled={squad.length > 0}
                aria-label="Squad Size"
                onChange={(event) => changeSquadSize(Number(event.target.value))}
              />
              <strong>{constraints.squadSize}</strong>
            </div>
            {squad.length > 0 && (
              <small>Clear the generated squad to change its size or slot constraints.</small>
            )}
          </div>

          <section className="standard-setup-section" aria-label="Squad Composition">
            <div className="breakdown-heading">
              <h3>Squad Composition</h3>
              <div
                className="squad-constraint-mode"
                role="radiogroup"
                aria-label="Squad constraint mode"
              >
                {(['simple', 'advanced'] as const).map((mode) => (
                  <label key={mode}>
                    <input
                      type="radio"
                      name={modeGroupId}
                      value={mode}
                      checked={advancedConstraints === (mode === 'advanced')}
                      disabled={squad.length > 0}
                      onChange={() => void changeConstraintMode(mode)}
                    />
                    {mode === 'simple' ? 'Simple' : 'Advanced'}
                  </label>
                ))}
              </div>
            </div>
            <div ref={filtersRef} className="squad-filter-content">
              <div className="current-constraint-summary" aria-label="Current squad constraints">
                <div className="current-constraint-summary-content">
                  <strong>Current constraints</strong>
                  {currentConstraintSummary.length > 0 ? (
                    <div className="constraint-summary-chips">
                      {currentConstraintSummary.map((summary) => (
                        <span key={summary}>{summary}</span>
                      ))}
                    </div>
                  ) : (
                    <p>No active squad-wide constraints.</p>
                  )}
                </div>

                <button
                  className="danger-button"
                  type="button"
                  disabled={!canResetConstraints}
                  onClick={resetConstraints}
                  title={
                    selectedPreset
                      ? `Reset to ${selectedPreset.name}`
                      : 'Reset custom squad constraints'
                  }
                >
                  Reset
                </button>
              </div>
              {!advancedConstraints ? (
                <SimpleSquadConstraints
                  constraints={constraints}
                  classLabels={dataset?.classLabels}
                  disabled={squad.length > 0}
                  onSave={saveBound}
                />
              ) : (
                <div className="squad-bounds-layout">
                  <fieldset className="constraint-group squad-bound-group">
                    <legend>Rarity Limits</legend>
                    <div className="bound-grid">
                      {[...operatorRarities].reverse().map((rarity) => (
                        <BoundPill
                          key={rarity}
                          label={
                            <span
                              className="bound-rarity-stars"
                              style={{ color: `var(--rarity-${rarity})` }}
                            >
                              {'★'.repeat(rarity)}
                            </span>
                          }
                          labelText={`${rarity}★`}
                          value={constraints.rarity[rarity]}
                          disabled={squad.length > 0}
                          onSave={(next) => saveBound('rarity', rarity, `${rarity}★`, next)}
                        />
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="constraint-group squad-bound-group">
                    <legend>Combined Rarity Limits</legend>
                    <div className="bound-grid bound-grid--aggregate">
                      {rarityGroupKeys.map((group) => (
                        <BoundPill
                          key={group}
                          label={rarityGroupDefinitions[group].label}
                          value={constraints.rarityGroups[group]}
                          disabled={squad.length > 0}
                          onSave={(next) =>
                            saveBound(
                              'rarityGroups',
                              group,
                              rarityGroupDefinitions[group].label,
                              next,
                            )
                          }
                        />
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="constraint-group squad-bound-group squad-bound-group--classes">
                    <legend>Class Limits</legend>
                    <div className="bound-grid bound-grid--classes">
                      {operatorClasses.map((operatorClass) => {
                        const classLabel = dataset?.classLabels?.[operatorClass] ?? operatorClass
                        return (
                          <BoundPill
                            key={operatorClass}
                            label={
                              <span className="bound-class-label">
                                <ClassIcon
                                  operatorClass={operatorClass}
                                  className="bound-class-icon"
                                />
                                <span>{classLabel}</span>
                              </span>
                            }
                            labelText={classLabel}
                            value={constraints.class[operatorClass]}
                            disabled={squad.length > 0}
                            onSave={(next) =>
                              saveBound('class', operatorClass, operatorClass, next)
                            }
                          />
                        )
                      })}
                    </div>
                  </fieldset>
                </div>
              )}
            </div>
          </section>
          {dataset && !validation.valid && validation.errors.length > 0 && (
            <SquadValidationBox errors={validation.errors} />
          )}
        </DispatchSetupPanel>

        {dataset && !validation.valid && validation.errors.length > 0 && (
          <SquadValidationBox errors={validation.errors} />
        )}
        {actionError && <ActionError message={actionError} onDismiss={() => onError(null)} />}
        {chainRerolls?.error && <SquadValidationBox errors={[chainRerolls.error]} />}

        <div className="squad-grid squad-grid--responsive">
          {slots.map((slot, index) => {
            const operator = squad[index]
            const inRange = index < constraints.squadSize
            const slotConstraint = constraints.slots[index] ?? createEmptySlotConstraint()
            const locked = Boolean(slotConstraint.operatorId)
            const kept = keptSlots.includes(index)
            const canReroll = Boolean(rerolls?.bySlot[index])
            const batchWarning = rerolls?.batchWarnings.get(index)
            const singleWarning = rerolls?.singleWarnings.get(index)
            const singleWarningId = `single-reroll-reason-${slot}`
            const constrained = !slotConstraintIsEmpty(slotConstraint)
            const indicatorOperators = dataset?.operators ?? finalOperatorPool
            const lockedPresentation =
              !operator &&
              inRange &&
              constrained &&
              (slotConstraint.operatorId || slotConstraint.mandatoryExclusivityGroup)
                ? lockedSlotPresentation(slotConstraint, finalOperatorPool)
                : null
            return (
              <div className={`squad-slot${!inRange ? ' squad-slot--disabled' : ''}`} key={slot}>
                {!inRange ? (
                  <UnavailableOperatorCard slot={slot} />
                ) : operator ? (
                  <OperatorCard
                    responsiveCompact
                    operator={operator}
                    replayOnRandomize={!kept && !(locked && useBatchReroll)}
                    topRightAdornment={
                      locked || kept ? (
                        <OperatorPadlock constrained={locked} />
                      ) : batchWarning ? (
                        <BatchRerollWarning reason={batchWarning} />
                      ) : undefined
                    }
                    overlay={
                      <div className="draft-operator-actions">
                        {singleWarning && (
                          <span
                            className="standard-squad-single-reroll-reason"
                            id={singleWarningId}
                          >
                            {singleWarning}
                          </span>
                        )}
                        <button
                          type="button"
                          className="draft-operator-action draft-operator-action--pick"
                          aria-label={`Reroll ${operator.name}`}
                          aria-describedby={singleWarning ? singleWarningId : undefined}
                          disabled={rolling || !canReroll}
                          title={
                            kept
                              ? 'Turn off Keep to reroll'
                              : canReroll || singleWarning
                                ? undefined
                                : 'No eligible replacement'
                          }
                          onClick={() => rerollSquad(index)}
                        >
                          Reroll
                        </button>
                        <button
                          type="button"
                          className="draft-operator-action"
                          aria-label={`Keep ${operator.name}`}
                          aria-pressed={kept}
                          disabled={rolling || locked}
                          onClick={() =>
                            setKeptSlots((current) =>
                              current.includes(index)
                                ? current.filter((slotIndex) => slotIndex !== index)
                                : [...current, index],
                            )
                          }
                        >
                          Keep
                        </button>
                      </div>
                    }
                  />
                ) : lockedPresentation ? (
                  <LockedSlotCard
                    presentation={lockedPresentation}
                    constraint={slotConstraint}
                    operators={indicatorOperators}
                    slot={slot}
                    onModify={() => setEditingSlot(index)}
                    onReset={() => resetSlotConstraint(index)}
                  />
                ) : (
                  <RandomOperatorCard
                    slot={slot}
                    constraint={slotConstraint}
                    constrained={constrained}
                    onModify={() => setEditingSlot(index)}
                    onReset={() => resetSlotConstraint(index)}
                  />
                )}
                {inRange && constrained && !operator && !lockedPresentation && (
                  <SlotClassConstraintIndicator
                    constraint={slotConstraint}
                    operators={indicatorOperators}
                  />
                )}
              </div>
            )
          })}
        </div>
      </section>
      {editingSlot !== null &&
        dataset &&
        squad.length === 0 &&
        editingSlot < constraints.squadSize && (
          <SquadConstraintEditor
            slotIndex={editingSlot}
            value={constraints.slots[editingSlot] ?? createEmptySlotConstraint()}
            resetValue={
              selectedPreset?.configuration.slots[editingSlot] ?? createEmptySlotConstraint()
            }
            constraints={constraints}
            operators={finalOperatorPool}
            subclassReferenceOperators={dataset.operators}
            classLabels={dataset.classLabels}
            onApply={(value) => saveSlotConstraint(editingSlot, value)}
            onClose={() => setEditingSlot(null)}
          />
        )}
      {presetNameDialog && (
        <TextInputDialog
          title={
            presetNameDialog.mode === 'save'
              ? 'Save squad preset'
              : presetNameDialog.mode === 'duplicate'
                ? 'Duplicate squad preset'
                : 'Rename squad preset'
          }
          initialValue={presetNameDialog.initialValue}
          confirmLabel={
            presetNameDialog.mode === 'save'
              ? 'Save'
              : presetNameDialog.mode === 'duplicate'
                ? 'Duplicate'
                : 'Rename'
          }
          onCancel={() => setPresetNameDialog(null)}
          onConfirm={confirmPresetName}
        />
      )}
    </>
  )
}
