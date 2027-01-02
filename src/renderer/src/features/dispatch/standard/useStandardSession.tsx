import { operatorIndex } from '../../../../../shared/operators/operatorIndex'
import useStandardChainPool from './useStandardChainPool'
import { rollLoadouts } from './standardLoadouts'
import { updateRendererPersistence } from '../../../persistence/rendererPersistence'
import useStandardRerolls from './useStandardRerolls'
import useStandardPresets from './useStandardPresets'
import useStandardConfiguration from './useStandardConfiguration'
import { useActionError } from '../../../components/common/ActionError'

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

import type { GarrisonDispatchControls } from '../garrison/garrisonDispatch'

import { useImportedArknightsAccount } from '../../../persistence/arknightsAccountState'

import { StandardSquadHistoryRecorder } from '../../history/standardSquadHistory'
import {
  createHistoryContext,
  historyClone,
  type HistoryContext,
} from '../../../../../shared/history/squadHistory'
import type { OperatorPreferences } from '../../../../../shared/operators/operatorPool'

import {
  useStandardSquadCheck,
  useStandardSquadWorker,
  type StandardSquadRequest,
} from './useStandardSquadWorker'
import { type RandomizerConstraints } from '../../../../../shared/squad/constraints'
import {
  applySquadConfiguration,
  squadConfigurationEquals,
  squadConfigurationFromConstraints,
  type StoredSquadPreset,
} from '../../../../../shared/squad/presets'
import { type Operator, type OperatorDataset } from '../../../../../shared/operators/operator'
import {
  filterEligibleOperators,
  generateSquad,
  rollSquadReroll,
  validateConstraints,
  type ConstraintValidationResult,
} from '../../../../../shared/squad/randomizer'
import { saveSquadHistoryEntry } from '../../../persistence/rendererPersistence'
import { ChainSession } from './StandardSupport'

export default function useStandardSession({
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
}) {
  const { confirmAction, showNotice } = useAppDialogs()
  const [actionError, onError] = useActionError()
  const filtersRef = useRef<HTMLDivElement>(null)
  const history = useRef<StandardSquadHistoryRecorder | null>(null)
  if (!history.current) history.current = new StandardSquadHistoryRecorder(saveSquadHistoryEntry)
  const [squad, setSquad] = useState<Operator[]>([])
  const [assignments, setAssignments] = useState<ReturnType<typeof rollLoadouts>>([])
  const [rollKeys, setRollKeys] = useState<number[]>([])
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
  const {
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
  } = useStandardConfiguration({
    commitChainMode,
    commitConstraints,
    liveChainMode,
    liveConstraints,
    reportMessage,
    savePresets,
    savedPresets,
  })
  const resetGeneratedSquad = useCallback((): void => {
    history.current!.clear()
    setAssignments([])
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
    const byId = operatorIndex(dataset.operators).byId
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
  const {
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
  } = useStandardPresets({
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
  })
  const {
    allKept,
    batchRerollLabel,
    chainRerolls,
    checkingInitial,
    checkingRerolls,
    keepableSlots,
    rerollInput,
    rerolls,
    useBatchReroll,
  } = useStandardRerolls({
    chain,
    chainValidation,
    chainValidationRequest,
    constraints,
    currentSquadConfiguration,
    dataset,
    finalOperatorPool,
    keptSlots,
    runWorker,
    squad,
  })
  const {
    availableChainOperators,
    chainInitialPool,
    chainOperatorGroups,
    chainPoolSize,
    showingExhausted,
  } = useStandardChainPool({
    chain,
    chainMode,
    chainPoolGroup,
    chainPoolSort,
    chainPoolView,
    constraints,
    dataset,
    finalOperatorPool,
    importedAccount,
    showChainHistory,
    squad,
  })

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
    if (!garrisonDispatch && liveLoadout !== loadout) {
      commitLoadout(loadout)
      updateRendererPersistence((state) => ({ ...state, standardLoadout: loadout }))
    }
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
      setRollKeys((keys) => next.map((_, i) => (keys[i] ?? 0) + (targets.includes(i) ? 1 : 0)))
      if (!garrisonDispatch && (liveLoadout.skills || liveLoadout.modules || assignments.length))
        setAssignments(rollLoadouts(next, liveLoadout, assignments, targets))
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
      setRollKeys((keys) => next.map((_, i) => (keys[i] ?? 0) + 1))
      if (!garrisonDispatch) setAssignments(rollLoadouts(next, liveLoadout))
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

  return {
    actionError,
    advancedConstraints,
    allKept,
    allPresets,
    applyPreset,
    applySetup,
    availableChainOperators,
    batchRerollLabel,
    canResetConstraints,
    chain,
    chainMode,
    chainOperatorGroups,
    chainPoolGroup,
    chainPoolSize,
    chainPoolSort,
    chainPoolView,
    chainRerolls,
    changeConstraintMode,
    changeSquadSize,
    checkingInitial,
    checkingRerolls,
    clearSquad,
    confirmPresetName,
    constraints,
    currentConstraintSummary,
    deleteSelectedPreset,
    duplicateSelectedPreset,
    editingSlot,
    filtersRef,
    generatedAt,
    assignments,
    loadout: garrisonDispatch ? undefined : loadout,
    setLoadout,
    rollKeys,
    importedAccount,
    keepableSlots,
    keptSlots,
    modeGroupId,
    onError,
    presetIsDirty,
    presetNameDialog,
    randomize,
    renameSelectedPreset,
    rerollSquad,
    rerolls,
    resetConstraints,
    resetSlotConstraint,
    rolling,
    saveAsPreset,
    saveBound,
    saveSlotConstraint,
    selectedPreset,
    selectedPresetId,
    setChainMode,
    setChainPoolGroup,
    setChainPoolSort,
    setChainPoolView,
    setEditingSlot,
    setKeptSlots,
    setPresetNameDialog,
    setSelectedPresetId,
    setup,
    showChainHistory,
    showingExhausted,
    squad,
    updateSelectedPreset,
    useBatchReroll,
    userPresets,
    validation,
  }
}
