import ChainPoolPanel from './ChainPoolPanel'
import StandardCompositionPanel from './StandardCompositionPanel'

import DispatchSetupPanel from '../../../components/dispatch/DispatchSetupPanel'
import KeepToggle from '../../../components/dispatch/KeepToggle'

import SquadValidationBox from '../../../components/dispatch/SquadValidationBox'

import SquadShareButton from '../../../components/sharing/SquadShareButton'
import ClearSquadButton from '../../../components/dispatch/ClearSquadButton'

import { BUILT_IN_SQUAD_PRESETS } from '../../../../../shared/squad/presets'

type Props = Pick<
  ReturnType<typeof import('./useStandardSession').default>,
  | 'advancedConstraints'
  | 'allKept'
  | 'allPresets'
  | 'applyPreset'
  | 'loadout'
  | 'setLoadout'
  | 'applySetup'
  | 'availableChainOperators'
  | 'batchRerollLabel'
  | 'canResetConstraints'
  | 'chain'
  | 'chainMode'
  | 'chainOperatorGroups'
  | 'chainPoolGroup'
  | 'chainPoolSize'
  | 'chainPoolSort'
  | 'chainPoolView'
  | 'changeConstraintMode'
  | 'changeSquadSize'
  | 'checkingInitial'
  | 'checkingRerolls'
  | 'clearSquad'
  | 'constraints'
  | 'currentConstraintSummary'
  | 'deleteSelectedPreset'
  | 'duplicateSelectedPreset'
  | 'filtersRef'
  | 'generatedAt'
  | 'importedAccount'
  | 'keepableSlots'
  | 'modeGroupId'
  | 'presetIsDirty'
  | 'randomize'
  | 'renameSelectedPreset'
  | 'rerollSquad'
  | 'rerolls'
  | 'resetConstraints'
  | 'rolling'
  | 'saveAsPreset'
  | 'saveBound'
  | 'selectedPreset'
  | 'selectedPresetId'
  | 'setChainMode'
  | 'setChainPoolGroup'
  | 'setChainPoolSort'
  | 'setChainPoolView'
  | 'setKeptSlots'
  | 'setSelectedPresetId'
  | 'setup'
  | 'showChainHistory'
  | 'showingExhausted'
  | 'squad'
  | 'updateSelectedPreset'
  | 'useBatchReroll'
  | 'userPresets'
  | 'validation'
> & { dataset: Parameters<typeof import('./useStandardSession').default>[0]['dataset'] }
export default function StandardSetupPanel({
  advancedConstraints,
  allKept,
  allPresets,
  applyPreset,
  loadout,
  setLoadout,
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
  changeConstraintMode,
  changeSquadSize,
  checkingInitial,
  checkingRerolls,
  clearSquad,
  constraints,
  currentConstraintSummary,
  dataset,
  deleteSelectedPreset,
  duplicateSelectedPreset,
  filtersRef,
  generatedAt,
  importedAccount,
  keepableSlots,
  modeGroupId,
  presetIsDirty,
  randomize,
  renameSelectedPreset,
  rerollSquad,
  rerolls,
  resetConstraints,
  rolling,
  saveAsPreset,
  saveBound,
  selectedPreset,
  selectedPresetId,
  setChainMode,
  setChainPoolGroup,
  setChainPoolSort,
  setChainPoolView,
  setKeptSlots,
  setSelectedPresetId,
  setup,
  showChainHistory,
  showingExhausted,
  squad,
  updateSelectedPreset,
  useBatchReroll,
  userPresets,
  validation,
}: Props): React.JSX.Element {
  return (
    <DispatchSetupPanel
      mode="standard"
      extraTabs={[
        ...(loadout
          ? [
              {
                label: 'Loadout',
                content: (
                  <section className="standard-setup-section" aria-label="Loadout">
                    {(
                      [
                        ['skills', 'Randomize Skills'],
                        ['modules', 'Randomize Modules'],
                        ['special', 'Include Special Modules'],
                      ] as const
                    ).map(([key, label]) => (
                      <div
                        key={key}
                        style={key === 'special' ? { paddingInlineStart: '1.5rem' } : undefined}
                      >
                        <label className="dispatch-setup__checkbox">
                          <input
                            type="checkbox"
                            checked={loadout[key]}
                            disabled={rolling || (key === 'special' && !loadout.modules)}
                            onChange={(event) =>
                              setLoadout({ ...loadout, [key]: event.target.checked })
                            }
                          />
                          <span>{label}</span>
                        </label>
                      </div>
                    ))}
                    <p>
                      Applies to newly rolled operators. Operators with only special modules can
                      always roll them when module randomization is on.
                    </p>
                  </section>
                ),
              },
            ]
          : []),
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
                <ChainPoolPanel
                  availableChainOperators={availableChainOperators}
                  chain={chain}
                  chainOperatorGroups={chainOperatorGroups}
                  chainPoolGroup={chainPoolGroup}
                  chainPoolSize={chainPoolSize}
                  chainPoolSort={chainPoolSort}
                  chainPoolView={chainPoolView}
                  importedAccount={importedAccount}
                  setChainPoolGroup={setChainPoolGroup}
                  setChainPoolSort={setChainPoolSort}
                  setChainPoolView={setChainPoolView}
                  showingExhausted={showingExhausted}
                />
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
            disabled={rolling || (useBatchReroll ? !rerolls?.batch : !dataset || !validation.valid)}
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

      <StandardCompositionPanel
        advancedConstraints={advancedConstraints}
        canResetConstraints={canResetConstraints}
        changeConstraintMode={changeConstraintMode}
        constraints={constraints}
        currentConstraintSummary={currentConstraintSummary}
        dataset={dataset}
        filtersRef={filtersRef}
        modeGroupId={modeGroupId}
        resetConstraints={resetConstraints}
        saveBound={saveBound}
        selectedPreset={selectedPreset}
        squad={squad}
      />
      {dataset && !validation.valid && validation.errors.length > 0 && (
        <SquadValidationBox errors={validation.errors} />
      )}
    </DispatchSetupPanel>
  )
}
