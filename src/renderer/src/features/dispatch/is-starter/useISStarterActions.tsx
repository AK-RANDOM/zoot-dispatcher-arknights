import { type Operator, type OperatorClass } from '../../../../../shared/operators/operator'
import {
  IS_RANDOM_VOUCHER_SET_ID,
  generateISOpening,
  randomChoice,
  isOpeningDifficultyLabel,
  isOpeningSelectionCosts,
  isOpeningBaseHopeCost,
  isOpeningConflicts,
  isSquadArtUrl,
  isVoucherSetArtUrl,
  type ISOpeningResult,
} from '../../../../../shared/is-starter/isStarter'
import {
  matchesISVoucher,
  isISTemporaryOperator,
  matchesISRecruitmentClass,
} from '../../../../../shared/is-starter/isStarterTemporaryOperators'
import { type OperatorSelectorOption } from '../../../components/operators/OperatorSelector'
type Area = 'opening' | 'squad' | 'voucher' | 'operators'
type Dependencies = {
  alterExclusivity: boolean
  budget: number
  classes:
    | readonly (
        | 'Vanguard'
        | 'Guard'
        | 'Defender'
        | 'Sniper'
        | 'Caster'
        | 'Medic'
        | 'Supporter'
        | 'Specialist'
      )[]
    | (
        | ''
        | 'Vanguard'
        | 'Guard'
        | 'Defender'
        | 'Sniper'
        | 'Caster'
        | 'Medic'
        | 'Supporter'
        | 'Specialist'
      )[]
  clearError: () => void
  current: (import('../../../../../shared/operators/operator').Operator | null)[]
  difficultyLevel: number
  fixedOperatorIds: (string | null)[]
  history: React.RefObject<import('./isStarterHistory').ISOpeningSquadHistoryRecorder | null>
  historyContext:
    import('../../../../../shared/history/squadHistory').HistoryContext | null | undefined
  keptSlots: boolean[]
  metadataRegion: import('../../../../../shared/operators/operator').ReleaseServer
  onMessage: (message: string) => void
  operators: readonly import('../../../../../shared/operators/operator').Operator[]
  picker: { kind: 'class' | 'operator'; slot: number } | null
  pool: import('../../../../../shared/operators/operator').Operator[]
  setError: React.Dispatch<React.SetStateAction<{ area: Area; message: string } | null>>
  setGeneratedAt: React.Dispatch<React.SetStateAction<Date | null>>
  setKeptSlots: React.Dispatch<React.SetStateAction<boolean[]>>
  setRevision: React.Dispatch<React.SetStateAction<number[]>>
  setSelected: React.Dispatch<
    React.SetStateAction<(import('../../../../../shared/operators/operator').Operator | null)[]>
  >
  setSquadId: React.Dispatch<React.SetStateAction<string>>
  setVoucherChoices: React.Dispatch<
    React.SetStateAction<
      (
        | ''
        | 'Vanguard'
        | 'Guard'
        | 'Defender'
        | 'Sniper'
        | 'Caster'
        | 'Medic'
        | 'Supporter'
        | 'Specialist'
      )[]
    >
  >
  setVoucherSetId: React.Dispatch<React.SetStateAction<string>>
  squad: import('../../../../../shared/is-starter/isStarter').ISOpeningSquad
  startingHope: number
  strategy: 'prioritize-squad' | 'prioritize-six' | 'exhaust-hope' | 'true-random'
  theme: import('../../../../../shared/is-starter/isStarter').ISOpeningTheme
  themeId: string
  upscaleZeroHope: boolean
  voucherSetId: string
}
export default function useISStarterActions({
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
}: Dependencies) {
  const reportError = (area: Area, reason: unknown): void =>
    setError({
      area,
      message: reason instanceof Error ? reason.message : String(reason),
    })
  const captureOpening = (
    members: (Operator | null)[],
    action: 'generate' | 'update',
    resultSquadId = squad.id,
    resultVoucherSetId = voucherSetId,
  ): void => {
    if (!historyContext || members.some((op) => !op)) return
    const resultSquad = theme.squads.find((value) => value.id === resultSquadId)!
    history.current!.capture(
      {
        members: members as Operator[],
        context: historyContext,
        eligibleOperatorIds: pool.map((op) => op.id),
        opening: {
          theme: `IS${theme.number}: ${theme.name}`,
          squad: resultSquad.name,
          squadIconUrl: isSquadArtUrl(resultSquad),
          voucherSet: theme.voucherSets.find((set) => set.id === resultVoucherSetId)!.name,
          voucherSetIconUrl: isVoucherSetArtUrl(resultVoucherSetId),
          startingHope,
          difficultyLabel: isOpeningDifficultyLabel(themeId, difficultyLevel),
        },
      },
      action,
    )
  }
  const showResult = (
    result: ISOpeningResult,
    resultSquadId = squad.id,
    resultVoucherSetId = voucherSetId,
  ): void => {
    captureOpening(result.operators, 'generate', resultSquadId, resultVoucherSetId)
    setGeneratedAt(new Date())
    setSelected(result.operators)
    setRevision((values) =>
      values.map((value, index) => (fixedOperatorIds[index] ? value : value + 1)),
    )
    clearError()
    onMessage(`${theme.name}: starting squad randomized.`)
  }
  const randomizeOperators = (): void => {
    try {
      showResult(
        generateISOpening({
          operators,
          squad,
          voucherSetId,
          strategy,
          upscaleZeroHope,
          alterExclusivity,
          themeId,
          region: metadataRegion,
          startingHope,
          difficultyLevel,
          voucherClasses: classes.filter((c) => c !== ''),
          fixedOperatorIds,
        }),
      )
    } catch (error) {
      reportError('operators', error)
    }
  }
  const selectionReason = (op: Operator, slot: number): string | undefined => {
    const others = current.filter(
      (value, index): value is Operator => index !== slot && value !== null,
    )
    if (isOpeningConflicts(op, others, alterExclusivity))
      return 'Already selected or conflicts with another operator'
    const next = current.map((value, index) => (index === slot ? op : value))
    if (
      isOpeningSelectionCosts(next, theme, squad, voucherSetId, difficultyLevel).reduce(
        (sum, cost) => sum + cost,
        0,
      ) > budget
    )
      return 'Not enough Hope'
    return undefined
  }
  const selectOperator = (op: Operator, slot: number, keep = false): void => {
    captureOpening(
      current.map((value, index) => (index === slot ? op : value)),
      'update',
    )
    setKeptSlots((slots) => slots.map((value, index) => (index === slot ? keep : value)))
    setGeneratedAt(new Date())
    setSelected(current.map((value, index) => (index === slot ? op : value)))
    setRevision((values) => values.map((value, index) => (index === slot ? value + 1 : value)))
    clearError()
  }
  const clearOperator = (slot: number, clearVoucher = false): void => {
    setSelected(current.map((op, index) => (index === slot ? null : op)))
    setKeptSlots((slots) => slots.map((value, index) => (index === slot ? false : value)))
    if (clearVoucher)
      setVoucherChoices((values) => values.map((value, index) => (index === slot ? '' : value)))
    clearError()
    onMessage(`Slot ${slot + 1} cleared.`)
  }
  const rerollOperator = (slot: number): void => {
    try {
      if (current.every(Boolean)) {
        const result = generateISOpening({
          operators,
          squad,
          voucherSetId,
          strategy,
          upscaleZeroHope,
          alterExclusivity,
          themeId,
          region: metadataRegion,
          startingHope,
          difficultyLevel,
          voucherClasses: classes.filter((c) => c !== ''),
          fixedOperatorIds: current.map((op, index) => (index === slot ? null : op!.id)),
          excludedOperatorIdsBySlot: current.map((op, index) => (index === slot ? op!.id : null)),
        })
        selectOperator(result.operators[slot], slot)
        return
      }
      const candidates = pool.filter(
        (op) =>
          op.id !== current[slot]?.id &&
          classes[slot] &&
          matchesISVoucher(op, classes[slot] as OperatorClass) &&
          !selectionReason(op, slot),
      )
      const preferred = candidates.filter(
        (op) =>
          squad.classes.some((operatorClass) => matchesISRecruitmentClass(op, operatorClass)) &&
          (!squad.subclasses || squad.subclasses.includes(op.subclass.id)),
      )
      let choices = candidates
      const prioritized =
        strategy === 'prioritize-squad'
          ? preferred
          : strategy === 'prioritize-six'
            ? candidates.filter((op) => op.rarity >= 5)
            : []
      if (prioritized.length) {
        const rarity = Math.max(...prioritized.map((op) => op.rarity))
        choices = prioritized.filter((op) => op.rarity === rarity)
      }
      const pricesFor = (op: Operator): number[] =>
        isOpeningSelectionCosts(
          current.map((value, index) => (index === slot ? op : value)),
          theme,
          squad,
          voucherSetId,
          difficultyLevel,
        )
      if (strategy === 'exhaust-hope') {
        const maximum = Math.max(...choices.map((op) => pricesFor(op).reduce((a, b) => a + b, 0)))
        choices = choices.filter((op) => pricesFor(op).reduce((a, b) => a + b, 0) === maximum)
      }
      let choice = randomChoice(choices)
      if (upscaleZeroHope && isOpeningBaseHopeCost(choice, theme) === 0) {
        const originalCosts = pricesFor(choice)
        let free = candidates.filter(
          (op) =>
            isOpeningBaseHopeCost(op, theme) === 0 &&
            pricesFor(op).every((cost, index) => index === slot || cost === originalCosts[index]),
        )
        const regular = free.filter((op) => !isISTemporaryOperator(op))
        if (regular.length) free = regular
        const rarity = Math.max(...free.map((op) => op.rarity))
        choice = randomChoice(free.filter((op) => op.rarity === rarity))
      }
      selectOperator(choice, slot)
    } catch {
      reportError('operators', 'No other operator fits this voucher and the remaining Hope.')
    }
  }
  const chooseSquad = (id: string, clearUnkept = false): boolean => {
    if (id === squad.id) return true
    const next = theme.squads.find((s) => s.id === id)!
    const preserved = current.map((op, index) => (clearUnkept && !keptSlots[index] ? null : op))
    if (
      isOpeningSelectionCosts(preserved, theme, next, voucherSetId, difficultyLevel).reduce(
        (sum, cost) => sum + cost,
        0,
      ) >
      startingHope + next.hopeBonus
    ) {
      reportError(
        'squad',
        clearUnkept
          ? 'Kept operators exceed this squad’s Hope. Turn off Keep or increase Hope.'
          : 'Selected operators exceed this squad’s Hope. Reroll an operator or increase Hope.',
      )
      return false
    }
    setSquadId(id)
    setSelected(preserved)
    clearError()
    return true
  }
  const chooseVouchers = (id: string): boolean => {
    if (id === voucherSetId) return true
    history.current!.clear()
    setGeneratedAt(null)
    setSelected([null, null, null])
    setKeptSlots([false, false, false])
    setVoucherChoices(['', '', ''])
    setVoucherSetId(id)
    if (id !== IS_RANDOM_VOUCHER_SET_ID) setRevision((values) => values.map((value) => value + 1))
    clearError()
    return true
  }
  const operatorOptions: OperatorSelectorOption[] =
    picker?.kind === 'operator'
      ? pool
          .filter(
            (op) =>
              classes[picker.slot] && matchesISVoucher(op, classes[picker.slot] as OperatorClass),
          )
          .sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name))
          .map((op) => {
            const disabledReason = selectionReason(op, picker.slot)
            return {
              key: op.id,
              label: op.name,
              operator: op,
              aliases: [
                op.subclass.name,
                ...(isISTemporaryOperator(op)
                  ? ['Temporary', op.rarity === 3 ? 'Reserve' : 'Elite']
                  : []),
              ],
              disabled: Boolean(disabledReason),
              disabledReason,
            }
          })
      : []
  return {
    chooseSquad,
    chooseVouchers,
    clearOperator,
    operatorOptions,
    randomizeOperators,
    reportError,
    rerollOperator,
    selectOperator,
    showResult,
  }
}
