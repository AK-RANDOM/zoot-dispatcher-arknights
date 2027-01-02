import { useCardDesign } from '../../../persistence/cardDesignPreferences'
import RollSlot from '../../../components/operators/RollSlot'
import StandardSetupPanel from './StandardSetupPanel'

import { ActionError } from '../../../components/common/ActionError'

import { type Dispatch, type SetStateAction } from 'react'
import SquadValidationBox from '../../../components/dispatch/SquadValidationBox'
import GarrisonDispatchRibbon from '../garrison/GarrisonDispatchRibbon'
import type { GarrisonDispatchControls } from '../garrison/garrisonDispatch'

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

import type { OperatorPreferences } from '../../../../../shared/operators/operatorPool'

import {
  createEmptySlotConstraint,
  slotConstraintIsEmpty,
  type RandomizerConstraints,
} from '../../../../../shared/squad/constraints'
import { type StoredSquadPreset } from '../../../../../shared/squad/presets'
import { type Operator, type OperatorDataset } from '../../../../../shared/operators/operator'

import { slots, BatchRerollWarning } from './StandardSupport'
import useStandardSession from './useStandardSession'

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
  const lockedDesign = useCardDesign() === 'locked'
  const {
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
    loadout,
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
  } = useStandardSession({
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
  })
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

        <StandardSetupPanel
          advancedConstraints={advancedConstraints}
          allKept={allKept}
          allPresets={allPresets}
          applyPreset={applyPreset}
          applySetup={applySetup}
          availableChainOperators={availableChainOperators}
          batchRerollLabel={batchRerollLabel}
          canResetConstraints={canResetConstraints}
          chain={chain}
          chainMode={chainMode}
          chainOperatorGroups={chainOperatorGroups}
          chainPoolGroup={chainPoolGroup}
          chainPoolSize={chainPoolSize}
          chainPoolSort={chainPoolSort}
          chainPoolView={chainPoolView}
          changeConstraintMode={changeConstraintMode}
          changeSquadSize={changeSquadSize}
          checkingInitial={checkingInitial}
          checkingRerolls={checkingRerolls}
          clearSquad={clearSquad}
          constraints={constraints}
          currentConstraintSummary={currentConstraintSummary}
          dataset={dataset}
          deleteSelectedPreset={deleteSelectedPreset}
          duplicateSelectedPreset={duplicateSelectedPreset}
          filtersRef={filtersRef}
          generatedAt={generatedAt}
          importedAccount={importedAccount}
          keepableSlots={keepableSlots}
          modeGroupId={modeGroupId}
          presetIsDirty={presetIsDirty}
          randomize={randomize}
          renameSelectedPreset={renameSelectedPreset}
          rerollSquad={rerollSquad}
          rerolls={rerolls}
          resetConstraints={resetConstraints}
          rolling={rolling}
          saveAsPreset={saveAsPreset}
          saveBound={saveBound}
          selectedPreset={selectedPreset}
          selectedPresetId={selectedPresetId}
          setChainMode={setChainMode}
          setChainPoolGroup={setChainPoolGroup}
          setChainPoolSort={setChainPoolSort}
          setChainPoolView={setChainPoolView}
          setKeptSlots={setKeptSlots}
          setSelectedPresetId={setSelectedPresetId}
          loadout={loadout}
          setLoadout={setLoadout}
          setup={setup}
          showChainHistory={showChainHistory}
          showingExhausted={showingExhausted}
          squad={squad}
          updateSelectedPreset={updateSelectedPreset}
          useBatchReroll={useBatchReroll}
          userPresets={userPresets}
          validation={validation}
        />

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
                <RollSlot
                  roll={
                    operator
                      ? operator.id + ':' + rollKeys[index]
                      : lockedPresentation
                        ? 'locked:' + lockedPresentation.operator.id
                        : 'vacant'
                  }
                >
                  {!inRange ? (
                    <UnavailableOperatorCard slot={slot} />
                  ) : operator ? (
                    <OperatorCard
                      responsiveCompact
                      operator={operator}
                      generatedLoadout={assignments[index]}
                      animationKey={rollKeys[index]}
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
                                ? 'Release to reroll'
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
                            aria-label={`${kept ? 'Release' : 'Keep'} ${operator.name}`}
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
                            {kept ? 'Release' : 'Keep'}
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
                      indicator={
                        lockedDesign && constrained ? (
                          <SlotClassConstraintIndicator
                            constraint={slotConstraint}
                            operators={indicatorOperators}
                          />
                        ) : null
                      }
                      slot={slot}
                      constraint={slotConstraint}
                      constrained={constrained}
                      onModify={() => setEditingSlot(index)}
                      onReset={() => resetSlotConstraint(index)}
                    />
                  )}
                </RollSlot>
                {!lockedDesign && inRange && constrained && !operator && !lockedPresentation && (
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
