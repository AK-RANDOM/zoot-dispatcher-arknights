import { useState } from 'react'
import RollSlot from '../../../components/operators/RollSlot'
import ISStarterOperatorPicker from './ISStarterOperatorPicker'
import ISStarterRecruitment from './ISStarterRecruitment'
import ISStarterSetupPanel from './ISStarterSetupPanel'

import { OpeningSquadDetails } from './ISStarterDisplay'

import type { HistoryContext } from '../../../../../shared/history/squadHistory'
import { type Operator, type ReleaseServer } from '../../../../../shared/operators/operator'
import {
  randomChoice,
  IS_RANDOM_VOUCHER_SET_ID,
  isOpeningSelectionCosts,
  isSquadArtUrl,
  isVoucherSetArtUrl,
} from '../../../../../shared/is-starter/isStarter'

import EventSelectorDropdown from '../../../components/common/EventSelectorDropdown'

import './ISStarterPage.css'
import { hopeIcon, OpeningChoice } from './ISStarterSupport'
import useISStarterSession from './useISStarterSession'

export default function ISStarterPage({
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
}): React.JSX.Element {
  const [squadRoll, setSquadRoll] = useState(0)
  const {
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
    selectVoucher,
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
  } = useISStarterSession({
    operators,
    historyContext,
    metadataRegion,
    alterExclusivity,
    ready,
    onMessage,
  })
  return (
    <section className="panel squad-panel is-opening" aria-label="IS Starter">
      <ISStarterSetupPanel
        alterExclusivity={alterExclusivity}
        applySetup={applySetup}
        canRandomizeAll={canRandomizeAll}
        clearOpening={clearOpening}
        costs={costs}
        current={current}
        difficultyLevel={difficultyLevel}
        generatedAt={generatedAt}
        hopeInput={hopeInput}
        keptOperatorIds={keptOperatorIds}
        keptSquad={keptSquad}
        keptVouchers={keptVouchers}
        leader={leader}
        metadataRegion={metadataRegion}
        onMessage={onMessage}
        openSetup={openSetup}
        operators={operators}
        pending={pending}
        pendingHope={pendingHope}
        randomVouchers={randomVouchers}
        reportError={reportError}
        selectedStrategy={selectedStrategy}
        setHopeInput={setHopeInput}
        setPending={setPending}
        setSetupError={setSetupError}
        setSquadId={(next) => {
          setSquadId(next)
          if (!keptSquad) setSquadRoll((n) => n + 1)
        }}
        setVoucherSetId={setVoucherSetId}
        setupError={setupError}
        showResult={showResult}
        squad={squad}
        startingHope={startingHope}
        strategy={strategy}
        strategyHelpId={strategyHelpId}
        theme={theme}
        themeId={themeId}
        themes={themes}
        upscaleHelpId={upscaleHelpId}
        upscaleZeroHope={upscaleZeroHope}
        voucher={voucher}
        voucherChoices={voucherChoices}
        voucherSetId={voucherSetId}
      />

      {actionError('opening')}
      <div className="is-opening__columns">
        <div className="is-opening__squad" role="group" aria-label="Squad setup">
          <OpeningChoice
            label="Squad"
            kept={keptSquad}
            ready={ready}
            onToggle={() => {
              clearError()
              setKeptSquad((value) => !value)
            }}
            onReroll={() => {
              const candidates = theme.squads.filter(
                (s) =>
                  s.id !== squad.id &&
                  isOpeningSelectionCosts(current, theme, s, voucherSetId, difficultyLevel).reduce(
                    (sum, cost) => sum + cost,
                    0,
                  ) <=
                    startingHope + s.hopeBonus,
              )
              if (candidates.length) {
                if (chooseSquad(randomChoice(candidates).id)) setSquadRoll((n) => n + 1)
              } else reportError('squad', 'No other squad fits the kept operators and Hope.')
            }}
          >
            <EventSelectorDropdown
              showLabel={false}
              label="Squad"
              value={squad.id}
              groups={['Class Squads', 'Non-Class Squads']}
              options={[...theme.squads]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((value) => ({
                  id: value.id,
                  name: value.name,
                  representative: null,
                  imageUrl: isSquadArtUrl(value),
                  group: value.classes.length ? 'Class Squads' : 'Non-Class Squads',
                }))}
              onChange={(id) => chooseSquad(id, true)}
            />
          </OpeningChoice>
          <div className="is-opening__squad-body">
            {actionError('squad')}
            <RollSlot roll={String(squadRoll)}>
              <OpeningSquadDetails squad={squad} />
            </RollSlot>
          </div>
        </div>
        <div className="is-opening__recruitment">
          <OpeningChoice
            label="Voucher set"
            kept={keptVouchers}
            ready={ready}
            onToggle={() => {
              clearError()
              setKeptVouchers((value) => !value)
            }}
            onReroll={() => {
              const candidates = theme.voucherSets.filter(
                (set) => set.id !== voucherSetId && set.id !== IS_RANDOM_VOUCHER_SET_ID,
              )
              if (candidates.length) chooseVouchers(randomChoice(candidates).id)
              else reportError('voucher', 'No other voucher set is available.')
            }}
          >
            <EventSelectorDropdown
              showLabel={false}
              label="Voucher set"
              value={voucherSetId}
              options={theme.voucherSets.map((set) => ({
                id: set.id,
                name: set.name,
                representative: null,
                imageUrl: isVoucherSetArtUrl(set.id),
              }))}
              onChange={chooseVouchers}
            />
          </OpeningChoice>
          <ISStarterRecruitment
            actionError={actionError}
            classes={classes}
            clearError={clearError}
            clearOperator={clearOperator}
            costs={costs}
            current={current}
            keptSlots={keptSlots}
            randomVouchers={randomVouchers}
            ready={ready}
            rerollOperator={rerollOperator}
            revision={revision}
            setKeptSlots={setKeptSlots}
            setPicker={setPicker}
            themeId={themeId}
          />
          <div className="is-opening__squad-actions is-opening__control-box">
            <button
              className="randomize-button"
              type="button"
              aria-label="Randomize operators"
              title="Randomize operators"
              disabled={!canRandomize}
              onClick={randomizeOperators}
            >
              Randomize
            </button>
            <div className="is-opening__hope-total" aria-live="polite">
              <strong>
                <img className="is-opening__hope-icon" src={hopeIcon} alt="" />
                Hope Left: {budget - spent}
              </strong>
              {squad.hopeBonus > 0 && <small>Includes +{squad.hopeBonus} from squad</small>}
            </div>
          </div>
        </div>
      </div>
      {picker && (
        <ISStarterOperatorPicker
          classes={classes}
          clearError={clearError}
          selectVoucher={selectVoucher}
          operatorOptions={operatorOptions}
          picker={picker}
          selectOperator={selectOperator}
          setPicker={setPicker}
        />
      )}
    </section>
  )
}
