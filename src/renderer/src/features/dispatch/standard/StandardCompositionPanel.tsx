import BoundPill from '../../../components/common/BoundPill'
import SimpleSquadConstraints from '../../../components/constraints/SimpleSquadConstraints'
import ClassIcon from '../../../components/common/ClassIcon'

import { rarityGroupDefinitions, rarityGroupKeys } from '../../../../../shared/squad/constraints'

import { operatorClasses, operatorRarities } from '../../../../../shared/operators/operator'

type Props = Pick<
  ReturnType<typeof import('./useStandardSession').default>,
  | 'advancedConstraints'
  | 'canResetConstraints'
  | 'changeConstraintMode'
  | 'constraints'
  | 'currentConstraintSummary'
  | 'filtersRef'
  | 'modeGroupId'
  | 'resetConstraints'
  | 'saveBound'
  | 'selectedPreset'
  | 'squad'
> & { dataset: Parameters<typeof import('./useStandardSession').default>[0]['dataset'] }
export default function StandardCompositionPanel({
  advancedConstraints,
  canResetConstraints,
  changeConstraintMode,
  constraints,
  currentConstraintSummary,
  dataset,
  filtersRef,
  modeGroupId,
  resetConstraints,
  saveBound,
  selectedPreset,
  squad,
}: Props): React.JSX.Element {
  return (
    <section className="standard-setup-section" aria-label="Squad Composition">
      <div className="breakdown-heading">
        <h3>Squad Composition</h3>
        <div className="squad-constraint-mode" role="radiogroup" aria-label="Squad constraint mode">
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
              selectedPreset ? `Reset to ${selectedPreset.name}` : 'Reset custom squad constraints'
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
                      saveBound('rarityGroups', group, rarityGroupDefinitions[group].label, next)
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
                          <ClassIcon operatorClass={operatorClass} className="bound-class-icon" />
                          <span>{classLabel}</span>
                        </span>
                      }
                      labelText={classLabel}
                      value={constraints.class[operatorClass]}
                      disabled={squad.length > 0}
                      onSave={(next) => saveBound('class', operatorClass, operatorClass, next)}
                    />
                  )
                })}
              </div>
            </fieldset>
          </div>
        )}
      </div>
    </section>
  )
}
