import useISStarterActions from './useISStarterActions'
import useISStarterRoster from './useISStarterRoster'
import useISStarterConfiguration from './useISStarterConfiguration'
import { ActionError, useActionError } from '../../../components/common/ActionError'

import { useState } from 'react'

import type { HistoryContext } from '../../../../../shared/history/squadHistory'
import {
  type Operator,
  type OperatorClass,
  type ReleaseServer,
} from '../../../../../shared/operators/operator'
import {
  IS_RANDOM_VOUCHER_SET_ID,
  IS_VOUCHER_CLASSES,
  isOpeningSelectionCosts,
} from '../../../../../shared/is-starter/isStarter'
import { isOpeningPool } from '../../../../../shared/is-starter/isStarterTemporaryOperators'

export default function useISStarterSession({
  operators,
  historyContext,
  metadataRegion,
  alterExclusivity,
  ready,
  onMessage,
}: {
  operators: readonly Operator[]
  historyContext?: HistoryContext | null
  metadataRegion: ReleaseServer
  alterExclusivity: boolean
  ready: boolean
  onMessage: (message: string) => void
}) {
  type Area = 'opening' | 'squad' | 'voucher' | 'operators'
  const [error, setError] = useActionError<{ area: Area; message: string }>()
  const clearError = () => setError(null)
  const actionError = (area: Area) =>
    error?.area === area ? <ActionError message={error.message} onDismiss={clearError} /> : null
  const {
    difficultyLevel,
    hopeInput,
    leader,
    selectedStrategy,
    setDifficultyLevel,
    setHopeInput,
    setSquadId,
    setStartingHope,
    setStrategy,
    setThemeId,
    setUpscaleZeroHope,
    setVoucherChoices,
    setVoucherSetId,
    squadId,
    startingHope,
    strategy,
    strategyHelpId,
    theme,
    themeId,
    themes,
    upscaleHelpId,
    upscaleZeroHope,
    voucherChoices,
    voucherSetId,
  } = useISStarterConfiguration({ metadataRegion })
  const {
    generatedAt,
    history,
    keptSlots,
    keptSquad,
    keptVouchers,
    picker,
    revision,
    selected,
    setGeneratedAt,
    setKeptSlots,
    setKeptSquad,
    setKeptVouchers,
    setPicker,
    setRevision,
    setSelected,
  } = useISStarterRoster()
  const squad = theme.squads.find((value) => value.id === squadId) ?? leader
  const pool = isOpeningPool(operators)
  const current = selected.map((op) =>
    op && pool.some((candidate) => candidate.id === op.id) ? op : null,
  )
  const voucher = theme.voucherSets.find((set) => set.id === voucherSetId)!
  const randomVouchers = voucherSetId === IS_RANDOM_VOUCHER_SET_ID
  const classes = randomVouchers ? voucherChoices : IS_VOUCHER_CLASSES[voucherSetId]
  const canRandomize = ready && classes.every(Boolean)
  const canRandomizeAll = ready && (!randomVouchers || !keptVouchers || canRandomize)
  const costs = isOpeningSelectionCosts(current, theme, squad, voucherSetId, difficultyLevel)
  const spent = costs.reduce((sum, cost) => sum + cost, 0)
  const budget = startingHope + squad.hopeBonus
  const keptOperatorIds = current.map((op, index) => (keptSlots[index] ? (op?.id ?? null) : null))
  const fixedOperatorIds = keptOperatorIds

  const [pending, setPending] = useState({
    themeId,
    difficultyLevel,
    strategy,
    upscaleZeroHope,
  })
  const [setupError, setSetupError] = useState('')
  const pendingHope = Number(hopeInput)
  const validHope = Number.isInteger(pendingHope) && pendingHope >= 4 && pendingHope <= 12
  const changingTheme = pending.themeId !== themeId
  const changingBudget = pendingHope !== startingHope || pending.difficultyLevel !== difficultyLevel
  const preserved = current.map((op, index) => (fixedOperatorIds[index] ? op : null))
  const pendingSpent = changingTheme
    ? 0
    : changingBudget
      ? isOpeningSelectionCosts(
          preserved,
          theme,
          squad,
          voucherSetId,
          pending.difficultyLevel,
        ).reduce((sum, cost) => sum + cost, 0)
      : spent
  const openSetup = () => {
    setPending({ themeId, difficultyLevel, strategy, upscaleZeroHope })
    setHopeInput(String(startingHope))
    setSetupError('')
  }

  const clearOpening = (): void => {
    history.current!.clear()
    setGeneratedAt(null)
    setSelected([null, null, null])
    setKeptSlots([false, false, false])
    setSquadId(leader.id)
    setKeptSquad(false)
    setKeptVouchers(false)
    setVoucherSetId(IS_RANDOM_VOUCHER_SET_ID)
    setVoucherChoices(['', '', ''])
    clearError()
  }
  const applySetup = (): boolean => {
    if (!validHope) {
      setSetupError('Enter a starting Hope value from 4 to 12.')
      return false
    }
    if (changingTheme) {
      const next = themes.find((value) => value.id === pending.themeId)!
      clearOpening()
      setThemeId(next.id)
      setSquadId(
        next.squads.find((value) => value.name === 'Leader Squad')?.id ?? next.squads[0].id,
      )
      setPicker(null)
    } else if (changingBudget) {
      if (pendingSpent > pendingHope + squad.hopeBonus) {
        setSetupError(
          'Kept operators exceed the new Hope budget. Turn off Keep or clear a slot first.',
        )
        return false
      }
      setSelected(preserved)
    }
    setStartingHope(pendingHope)
    setDifficultyLevel(pending.difficultyLevel)
    setStrategy(pending.strategy)
    setUpscaleZeroHope(pending.upscaleZeroHope)
    clearError()
    return true
  }
  const {
    chooseSquad,
    chooseVouchers,
    clearOperator,
    operatorOptions,
    randomizeOperators,
    reportError,
    rerollOperator,
    selectOperator,
    showResult,
  } = useISStarterActions({
    alterExclusivity,
    budget,
    classes,
    clearError,
    current,
    difficultyLevel,
    fixedOperatorIds,
    history,
    historyContext,
    keptSlots,
    metadataRegion,
    onMessage,
    operators,
    picker,
    pool,
    setError,
    setGeneratedAt,
    setKeptSlots,
    setRevision,
    setSelected,
    setSquadId,
    setVoucherChoices,
    setVoucherSetId,
    squad,
    startingHope,
    strategy,
    theme,
    themeId,
    upscaleZeroHope,
    voucherSetId,
  })

  return {
    actionError,
    applySetup,
    budget,
    canRandomize,
    canRandomizeAll,
    chooseSquad,
    chooseVouchers,
    classes,
    clearError,
    clearOpening,
    clearOperator,
    costs,
    current,
    difficultyLevel,
    generatedAt,
    hopeInput,
    keptOperatorIds,
    keptSlots,
    keptSquad,
    keptVouchers,
    leader,
    openSetup,
    operatorOptions,
    pending,
    pendingHope,
    picker,
    randomVouchers,
    randomizeOperators,
    reportError,
    rerollOperator,
    revision,
    selectVoucher: (slot: number, value: OperatorClass) => {
      setVoucherChoices((values) => values.map((c, index) => (index === slot ? value : c)))
      setSelected(current.map((op, index) => (index === slot ? null : op)))
      setKeptSlots((values) => values.map((kept, index) => (index === slot ? false : kept)))
      setRevision((values) => values.map((n, index) => (index === slot ? n + 1 : n)))
    },
    selectOperator,
    selectedStrategy,
    setHopeInput,
    setKeptSlots,
    setKeptSquad,
    setKeptVouchers,
    setPending,
    setPicker,
    setSetupError,
    setSquadId,
    setVoucherSetId,
    setupError,
    showResult,
    spent,
    squad,
    startingHope,
    strategy,
    strategyHelpId,
    theme,
    themeId,
    themes,
    upscaleHelpId,
    upscaleZeroHope,
    voucher,
    voucherChoices,
    voucherSetId,
  }
}
