import { useMemo, useState } from 'react'
import type { Operator } from '../../../../shared/operators/operator'
import ClassIcon from '../common/ClassIcon'
import { FactionIcon } from '../filters/FilterAssetIcon'
import { EliteIcon, UnownedOperatorIndicator } from '../operators/OperatorEliteLevel'
import { slidersIconPath } from '../common/slidersIcon'
import {
  applyManualOperatorExclusions,
  buildGlobalFilterOperatorPool,
  setDisplayedOperatorsExcluded,
  setOperatorExcluded,
} from '../../../../shared/operators/operatorPool'
import {
  appearanceChoiceForOperator,
  appearanceLabel,
  notifyOperatorAppearanceChanged,
  resolveAccountAppearance,
} from '../common/operatorAppearance'
import { useImportedArknightsAccount } from '../../persistence/arknightsAccountState'
import AppearancePicker, { compareSkinsByRelease, defaultArtChoice } from './PoolAppearancePicker'
import {
  togglePoolGroup,
  comparePoolGroups,
  comparePoolOperators,
  OperatorEntry,
  groupLabel,
} from './PoolPanelPresentation'
import './PoolPanel.css'
import PoolSortControls from './PoolSortControls'
import useCuratePresentation, {
  type CuratePresentation,
} from '../../features/operators/curate/useCuratePresentation'

const poolIcons = {
  view: slidersIconPath,
  add: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  remove:
    'M3 3l18 18M9.5 5.3A11 11 0 0 1 12 5c6.5 0 10 7 10 7a19 19 0 0 1-3 4M6 6.8A18 18 0 0 0 2 12s3.5 7 10 7a11 11 0 0 0 5-1.2M10 10a3 3 0 0 0 4 4',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  chevron: 'M6 9l6 6 6-6',
}
function PoolIcon({ name }: { name: keyof typeof poolIcons }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={poolIcons[name]} />
    </svg>
  )
}

function PoolGroupLabel({
  groupBy,
  operator,
  label,
  includedCount,
  total,
}: {
  includedCount: number
  total: number
  groupBy: string
  operator: Operator
  label: string
}) {
  const name =
    groupBy === 'rarity' ? (
      <span
        className="pool-group-stars"
        aria-label={label}
        role="img"
        style={{ color: `var(--rarity-${operator.rarity})` }}
      >
        {'\u2605'.repeat(operator.rarity)}
      </span>
    ) : (
      <span>{label}</span>
    )
  let icon
  if (groupBy === 'class') icon = <ClassIcon operatorClass={operator.class} />
  if (groupBy === 'mainFaction') {
    const id = operator.faction.primary?.at(-1) ?? operator.faction.main
    if (id) icon = <FactionIcon id={id} />
  }
  if (groupBy === 'accountState') {
    if (label === 'Not Owned') icon = <UnownedOperatorIndicator iconOnly />
    else if (label === 'E0' || label === 'E1' || label === 'E2')
      icon = <EliteIcon elite={label === 'E2' ? 2 : label === 'E1' ? 1 : 0} />
  }
  return (
    <>
      {icon && (
        <span className="pool-group-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="pool-group-details">
        {name}{' '}
        <span className="pool-group-count" title="Eligible operators / all operators in this group">
          {includedCount} / {total}
        </span>
      </span>
    </>
  )
}

function PoolPanel({
  dataset,
  constraints,
  preferences,
  onPreferencesChange,
  presentation = undefined as CuratePresentation | undefined,
}) {
  const importedAccount = useImportedArknightsAccount() ?? null
  const [viewOpen, setViewOpen] = useState(false)
  const [stateFilter, setStateFilter] = useState('all')
  const [search, setSearch] = useState('')
  const localPresentation = useCuratePresentation()
  const {
    groupBy: selectedGroupBy,
    setGroupBy,
    groupDirection,
    setGroupDirection,
    operatorSort,
    setOperatorSort,
    collapsedGroups,
    setCollapsedGroups,
    reversedGroups,
    setReversedGroups,
  } = presentation ?? localPresentation
  const groupBy = selectedGroupBy === 'accountState' && !importedAccount ? 'none' : selectedGroupBy
  const [appearanceOperator, setAppearanceOperator] = useState(null)
  const globalFilterEligible = useMemo(
    () => buildGlobalFilterOperatorPool(dataset.operators, constraints),
    [constraints, dataset],
  )
  const excludedIds = useMemo(
    () => new Set(preferences.excludedOperatorIds),
    [preferences.excludedOperatorIds],
  )
  const finalPool = useMemo(
    () => applyManualOperatorExclusions(globalFilterEligible, preferences.excludedOperatorIds),
    [globalFilterEligible, preferences.excludedOperatorIds],
  )
  const displayed = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return globalFilterEligible.filter((operator) => {
      const excluded = excludedIds.has(operator.id)
      if (stateFilter === 'included' && excluded) return false
      if (stateFilter === 'excluded' && !excluded) return false
      if (query && !operator.name.toLocaleLowerCase().includes(query)) return false
      return true
    })
  }, [excludedIds, globalFilterEligible, search, stateFilter])
  const groups = useMemo(() => {
    const map = new Map()
    for (const operator of displayed) {
      const label = groupLabel(operator, groupBy, dataset, constraints, importedAccount)
      const values = map.get(label) ?? []
      values.push(operator)
      map.set(label, values)
    }
    const entries = [...map.entries()].map(([label, operators]) => [
      label,
      [...operators].sort((left, right) =>
        comparePoolOperators(
          left,
          right,
          operatorSort,
          constraints,
          preferences.showAccountProgression ? importedAccount : null,
        ),
      ),
    ])
    if (groupBy === 'none') return entries
    return entries.sort((left, right) =>
      comparePoolGroups(left, right, groupBy, constraints, groupDirection),
    )
  }, [
    constraints,
    dataset,
    displayed,
    groupBy,
    groupDirection,
    importedAccount,
    operatorSort,
    preferences.showAccountProgression,
  ])
  const visibleCount = groups.reduce(
    (count, [label, operators]) => count + (collapsedGroups.has(label) ? 0 : operators.length),
    0,
  )
  const setGroupExcluded = (operators, excluded) => {
    onPreferencesChange({
      ...preferences,
      excludedOperatorIds: setDisplayedOperatorsExcluded(
        preferences.excludedOperatorIds,
        operators.map((operator) => operator.id),
        excluded,
      ),
    })
  }
  const toggleOperator = (operator) => {
    onPreferencesChange({
      ...preferences,
      excludedOperatorIds: setOperatorExcluded(
        preferences.excludedOperatorIds,
        operator.id,
        !excludedIds.has(operator.id),
      ),
    })
  }
  const chooseAppearance = (operator, choice) => {
    onPreferencesChange({
      ...preferences,
      operatorAppearances: {
        ...preferences.operatorAppearances,
        [operator.id]: choice,
      },
    })
    notifyOperatorAppearanceChanged()
    setAppearanceOperator(null)
  }
  const toggleGroupDirection = () =>
    setGroupDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
  const toggleOneGroupDirection = (label) => {
    setReversedGroups((current) => {
      const next = new Set(current)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }
  return (
    <section className="panel pool-panel" aria-labelledby="pool-heading">
      <h2 id="pool-heading">Curate operators</h2>
      <div className="field pool-search">
        <input
          aria-label="Search operators"
          type="search"
          value={search}
          placeholder="Search operators…"
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="pool-controls">
        <button
          type="button"
          className="secondary-button pool-view-toggle"
          aria-expanded={viewOpen}
          aria-controls="pool-view"
          onClick={() => setViewOpen(!viewOpen)}
        >
          <PoolIcon name="view" />
          View options
          <PoolIcon name="chevron" />
        </button>
        <button
          className="danger-button pool-reset"
          type="button"
          title="Reset all individual exclusions"
          disabled={preferences.excludedOperatorIds.length === 0}
          onClick={() => onPreferencesChange({ ...preferences, excludedOperatorIds: [] })}
        >
          <PoolIcon name="reset" />
          Reset exclusions
        </button>
        <div className="pool-toolbar" id="pool-view">
          <label className="field">
            <span>Pool state</span>
            <select value={stateFilter} onChange={(event) => setStateFilter(event.target.value)}>
              <option value="all">All</option>
              <option value="included">Included</option>
              <option value="excluded">Excluded</option>
            </select>
          </label>
          <PoolSortControls
            hasAccount={Boolean(importedAccount)}
            operatorSort={operatorSort}
            groupBy={groupBy}
            onSortChange={setOperatorSort}
            onGroupChange={(value) => {
              setGroupBy(value)
              setCollapsedGroups(new Set())
              setReversedGroups(new Set())
            }}
          />
        </div>

        <div className="pool-information" role="status">
          <div className="pool-information-copy">
            <span>
              <strong>{finalPool.length}</strong> Eligible
            </span>
            <span>
              <strong>{visibleCount}</strong> Displayed
            </span>
            <span>
              <strong>{globalFilterEligible.length}</strong> Global Filter
            </span>
          </div>
          {groupBy !== 'none' ? (
            <button
              type="button"
              className="pool-group-direction-toggle"
              aria-label={`Group order: ${groupDirection === 'asc' ? 'ascending' : 'descending'}. Toggle group order.`}
              title={`Group order: ${groupDirection === 'asc' ? 'Ascending' : 'Descending'}`}
              onClick={toggleGroupDirection}
            >
              <span aria-hidden="true">{groupDirection === 'asc' ? '↑' : '↓'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="pool-group-direction-toggle"
              aria-label={`Operator order: ${reversedGroups.has('All operators') ? 'reversed' : 'normal'}. Toggle operator order.`}
              title={`Operator order: ${reversedGroups.has('All operators') ? 'Reverse' : 'Normal'}`}
              onClick={() => toggleOneGroupDirection('All operators')}
            >
              <span aria-hidden="true">{reversedGroups.has('All operators') ? '↓' : '↑'}</span>
            </button>
          )}
        </div>
      </div>
      <div className="pool-groups pool-presentation--imageGrid">
        {groups.map(([label, operators]) => {
          const collapsed = collapsedGroups.has(label)
          const reversed = reversedGroups.has(label)
          const groupName =
            search.trim() || stateFilter !== 'all'
              ? groupBy === 'none'
                ? 'Matching operators'
                : `Matching operators in ${label}`
              : label
          const includedCount = operators.filter((operator) => !excludedIds.has(operator.id)).length
          const visibleOperators = reversed ? [...operators].reverse() : operators
          return (
            <section className="pool-group" key={label}>
              <div className="pool-group-heading">
                <button
                  type="button"
                  className="pool-group-collapse"
                  aria-expanded={!collapsed}
                  onClick={() => setCollapsedGroups((current) => togglePoolGroup(current, label))}
                >
                  <span className="pool-group-name">
                    <span aria-hidden="true">{collapsed ? '\u25b8' : '\u25be'}</span>
                    <PoolGroupLabel
                      groupBy={groupBy}
                      operator={operators[0]}
                      label={groupName}
                      includedCount={includedCount}
                      total={operators.length}
                    />
                  </span>
                </button>
                {(['add', 'remove'] as const).map((action) => {
                  const remove = action === 'remove'
                  const description = remove
                    ? `Exclude all: ${groupName} (${includedCount})`
                    : `Include all: ${groupName} (${operators.length - includedCount})`
                  return (
                    <button
                      type="button"
                      key={action}
                      className="pool-group-eye"
                      aria-label={description}
                      title={description}
                      disabled={remove ? includedCount === 0 : includedCount === operators.length}
                      onClick={() => setGroupExcluded(operators, remove)}
                    >
                      <PoolIcon name={action} />
                    </button>
                  )
                })}
                <button
                  type="button"
                  className="pool-group-sort-toggle"
                  aria-label={`${label} operator order: ${reversed ? 'reversed' : 'normal'}. Toggle operator order.`}
                  title={`${label}: ${reversed ? 'Reverse' : 'Normal'} operator order`}
                  onClick={() => toggleOneGroupDirection(label)}
                >
                  <span aria-hidden="true">{reversed ? '↓' : '↑'}</span>
                </button>
              </div>
              {!collapsed && (
                <div className="pool-entries">
                  {visibleOperators.map((operator) => {
                    const appearanceChoice = appearanceChoiceForOperator(preferences, operator.id)
                    return (
                      <OperatorEntry
                        key={operator.id}
                        operator={operator}
                        included={!excludedIds.has(operator.id)}
                        importedAccount={importedAccount}
                        showAccountProgression={preferences.showAccountProgression}
                        metadataRegion={preferences.metadataRegion}
                        appearanceChoice={appearanceChoice}
                        appearanceRandomSeed={preferences.appearanceRandomSeed}
                        accountAppearance={
                          resolveAccountAppearance(
                            operator,
                            importedAccount,
                            preferences.metadataRegion,
                          ).choice
                        }
                        appearanceName={appearanceLabel(
                          operator,
                          appearanceChoice === 'account' && !importedAccount
                            ? 'e2'
                            : appearanceChoice,
                          preferences.gameLocale,
                          preferences.appearanceRandomSeed,
                          resolveAccountAppearance(
                            operator,
                            importedAccount,
                            preferences.metadataRegion,
                          ),
                          preferences.metadataRegion,
                        )}
                        onToggle={() => toggleOperator(operator)}
                        onAppearance={() => setAppearanceOperator(operator)}
                      />
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
        {displayed.length === 0 && (
          <div className="pool-empty">No operators match the current Curate view.</div>
        )}
      </div>
      {appearanceOperator && (
        <AppearancePicker
          operator={appearanceOperator}
          preferences={preferences}
          importedAccount={importedAccount}
          onChoose={(choice) => chooseAppearance(appearanceOperator, choice)}
          onClose={() => setAppearanceOperator(null)}
        />
      )}
    </section>
  )
}
export {
  togglePoolGroup,
  comparePoolGroups,
  comparePoolOperators,
  compareSkinsByRelease,
  defaultArtChoice,
  PoolPanel as default,
}
