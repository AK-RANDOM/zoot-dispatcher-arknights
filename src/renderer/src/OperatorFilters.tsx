import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { RandomizerConstraints } from '../../shared/constraints'
import {
  operatorGenders,
  type Operator,
  type OperatorClass,
  type OperatorDataset,
  type OperatorGender,
} from '../../shared/operator'
import {
  buildFactionTree,
  buildRaceFilterGroups,
  buildRaceFilterIds,
  buildSubclassFilterGroups,
  descendantFactionIds,
  factionNodeState,
  regionalFilterDataset,
  type FactionNode,
} from '../../shared/operatorFilterCatalog'
import { resolveSlotClassClick } from './ClassSelector'
import ClassPickerOption from './ClassPickerOption'
import { FactionIcon, SubclassIcon } from './FilterAssetIcon'
import { TreeGroup, TriStateCheckbox } from './FilterTreeGroup'
import './OperatorFilters.css'

function withExclusion<Id extends string>(current: readonly Id[], id: Id, enabled: boolean): Id[] {
  if (enabled) return current.filter((value) => value !== id)
  return current.includes(id) ? [...current] : [...current, id]
}

const genderLabels: Record<OperatorGender, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Others',
}

function FilterSearch({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}): React.JSX.Element {
  return (
    <div className="filter-search">
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {!value && (
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          stroke="currentColor"
          fill="none"
          strokeWidth="2"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
      )}
    </div>
  )
}

function searchKey(value: string): string {
  return value.trim().toLowerCase().replaceAll('æ', 'ae').normalize('NFD').replace(/\p{M}/gu, '')
}

function FactionLabel({ node }: { node: FactionNode }): React.JSX.Element {
  return (
    <>
      <FactionIcon id={node.id} className="operator-filter-faction-icon" />
      <span>
        {node.name}{' '}
        <span className="faction-count" title="Active operators / total operators">
          ({node.activeCount}/{node.operatorCount})
        </span>
      </span>
    </>
  )
}

export default function OperatorFilters({
  dataset: fullDataset,
  activeOperators,
  constraints,
  onChange,
  sourceFilters,
}: {
  activeOperators: readonly Operator[]
  dataset: OperatorDataset
  constraints: RandomizerConstraints
  onChange: (update: (current: RandomizerConstraints) => RandomizerConstraints) => void
  sourceFilters?: ReactNode
}): React.JSX.Element {
  const dataset = useMemo(
    () => regionalFilterDataset(fullDataset, constraints.release.server),
    [fullDataset, constraints.release.server],
  )
  const subclassesByClass = useMemo(
    () => buildSubclassFilterGroups(dataset, fullDataset.operators),
    [dataset, fullDataset],
  )
  const raceGroups = useMemo(() => buildRaceFilterGroups(dataset), [dataset])
  const [raceSearch, setRaceSearch] = useState('')
  const query = searchKey(raceSearch)
  const raceSections = raceGroups.map((group) => ({
    ...group,
    matches: group.races.filter((race) => searchKey(race.name).includes(query)),
  }))
  const [selectedClass, setSelectedClass] = useState<OperatorClass | null>(null)
  const subclassFilterRef = useRef<HTMLFieldSetElement>(null)
  const factionTree = useMemo(
    () =>
      buildFactionTree(dataset, constraints.faction, new Set(activeOperators.map((op) => op.id))),
    [dataset, constraints.faction, activeOperators],
  )
  const [factionSearch, setFactionSearch] = useState('')
  const factionQuery = searchKey(factionSearch)
  const factionSections = factionTree.map((parent) => {
    const match = searchKey(parent.name).includes(factionQuery)
    const matches = match
      ? parent.children
      : parent.children.filter((node) => searchKey(node.name).includes(factionQuery))
    return { parent, matches, hidden: !match && !matches.length }
  })
  // Keep each group mounted across searches and viewport changes.
  const factionColumns = [
    factionSections.filter((_, i) => i % 2 === 0),
    factionSections.filter((_, i) => i % 2 === 1),
  ]
  const excludedSubclasses = new Set(constraints.subclass.excludedIds)
  const excludedFactions = new Set(constraints.faction.excludedIds)
  const excludedRaces = new Set(constraints.race?.excludedIds ?? [])
  const selectedSubclasses = selectedClass
    ? (subclassesByClass.find(({ operatorClass }) => operatorClass === selectedClass)?.subclasses ??
      [])
    : []
  const allSubclassIds = useMemo(
    () => subclassesByClass.flatMap(({ subclasses }) => subclasses.map(({ id }) => id)),
    [subclassesByClass],
  )
  const classes = subclassesByClass
    .filter((group) => group.subclasses.some(({ id }) => !excludedSubclasses.has(id)))
    .map((group) => group.operatorClass)
  // Global filters store only subclass exclusions. Remember partial selections while a class is off.
  const previousSelections = useRef(new Map<OperatorClass, string[]>())
  const allFactionIds = useMemo(
    () => [...new Set(factionTree.flatMap(descendantFactionIds))],
    [factionTree],
  )
  const allRaceIds = useMemo(() => buildRaceFilterIds(dataset), [dataset])

  useEffect(() => {
    const closeSubclassPanel = (event: Event): void => {
      const target = event.target
      if (target instanceof Node && !subclassFilterRef.current?.contains(target)) {
        setSelectedClass(null)
      }
    }
    document.addEventListener('pointerdown', closeSubclassPanel)
    document.addEventListener('focusin', closeSubclassPanel)
    return () => {
      document.removeEventListener('pointerdown', closeSubclassPanel)
      document.removeEventListener('focusin', closeSubclassPanel)
    }
  }, [])

  const setAllSubclassState = (enabled: boolean): void => {
    previousSelections.current.clear()
    if (!enabled) setSelectedClass(null)
    onChange((current) => ({
      ...current,
      subclass: {
        excludedIds: enabled
          ? current.subclass.excludedIds.filter((id) => !allSubclassIds.includes(id))
          : [...new Set([...current.subclass.excludedIds, ...allSubclassIds])],
      },
    }))
  }
  const setAllFactionState = (enabled: boolean): void => {
    onChange((current) => ({
      ...current,
      faction: {
        ...current.faction,
        excludedIds: enabled
          ? current.faction.excludedIds.filter((id) => !allFactionIds.includes(id))
          : [...new Set([...current.faction.excludedIds, ...allFactionIds])],
      },
    }))
  }
  const setRaceState = (ids: string[], enabled: boolean): void => {
    onChange((current) => ({
      ...current,
      race: {
        excludedIds: enabled
          ? (current.race?.excludedIds ?? []).filter((id) => !ids.includes(id))
          : [...new Set([...(current.race?.excludedIds ?? []), ...ids])],
      },
    }))
  }
  const setSelectedClassState = (enabled: boolean): void => {
    onChange((current) => {
      const next = new Set(current.subclass.excludedIds)
      for (const subclass of selectedSubclasses) {
        if (enabled) next.delete(subclass.id)
        else next.add(subclass.id)
      }
      return { ...current, subclass: { excludedIds: [...next] } }
    })
  }
  const handleClassClick = (operatorClass: OperatorClass): void => {
    const next = resolveSlotClassClick(classes, selectedClass, operatorClass)
    setSelectedClass(next.openClass)
    const enable = next.classes.includes(operatorClass)
    if (enable === classes.includes(operatorClass)) return

    const ids = subclassesByClass
      .find((group) => group.operatorClass === operatorClass)!
      .subclasses.map(({ id }) => id)
    if (!enable)
      previousSelections.current.set(
        operatorClass,
        ids.filter((id) => !excludedSubclasses.has(id)),
      )
    const restore = previousSelections.current.get(operatorClass) ?? ids
    if (enable) previousSelections.current.delete(operatorClass)
    onChange((current) => ({
      ...current,
      subclass: {
        excludedIds: enable
          ? current.subclass.excludedIds.filter((id) => !restore.includes(id))
          : [...new Set([...current.subclass.excludedIds, ...ids])],
      },
    }))
  }
  const toggleFaction = (node: FactionNode, enabled: boolean): void => {
    onChange((current) => {
      const next = new Set(current.faction.excludedIds)
      for (const id of descendantFactionIds(node)) {
        if (enabled) next.delete(id)
        else next.add(id)
      }
      return { ...current, faction: { ...current.faction, excludedIds: [...next] } }
    })
  }
  const toggleRace = (raceId: string, enabled: boolean): void => {
    onChange((current) => ({
      ...current,
      race: { excludedIds: withExclusion(current.race?.excludedIds ?? [], raceId, enabled) },
    }))
  }

  const selectedClassLabel = selectedClass
    ? (dataset.classLabels?.[selectedClass] ?? selectedClass)
    : null

  return (
    <div className="operator-filter-layout">
      {sourceFilters}

      <fieldset
        ref={subclassFilterRef}
        className="constraint-group detail-group operator-filter-subclass-filter"
      >
        <legend>Subclass</legend>
        <div className="operator-filter-global-actions">
          <span>All classes</span>
          <div className="operator-filter-subclass-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setAllSubclassState(true)}
            >
              All
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setAllSubclassState(false)}
            >
              None
            </button>
          </div>
        </div>
        <div
          className="operator-filter-class-selector"
          role="group"
          aria-label="Subclass parent class"
        >
          {subclassesByClass.map(({ operatorClass, subclasses }) => {
            const enabledCount = subclasses.filter(({ id }) => !excludedSubclasses.has(id)).length
            const classLabel = dataset.classLabels?.[operatorClass] ?? operatorClass
            return (
              <ClassPickerOption
                key={operatorClass}
                operatorClass={operatorClass}
                label={classLabel}
                type="button"
                className={`operator-filter-class-tab${selectedClass === operatorClass ? ' is-active' : ''}`}
                aria-expanded={selectedClass === operatorClass}
                aria-pressed={enabledCount > 0}
                disabled={subclasses.length === 0}
                title={
                  enabledCount === 0
                    ? `Enable ${classLabel} and show subclasses`
                    : selectedClass === operatorClass
                      ? `Disable ${classLabel}`
                      : `Show ${classLabel} subclasses`
                }
                onClick={() => handleClassClick(operatorClass)}
              >
                <small>
                  {enabledCount}/{subclasses.length}
                </small>
              </ClassPickerOption>
            )
          })}
        </div>
        {selectedClass && selectedClassLabel && (
          <div className="operator-filter-subclass-panel">
            <div className="operator-filter-subclass-panel-heading">
              <strong>{selectedClassLabel} subclasses</strong>
              <div className="operator-filter-subclass-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setSelectedClassState(true)}
                >
                  All
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setSelectedClassState(false)}
                >
                  None
                </button>
              </div>
            </div>
            <div className="operator-filter-subclass-tiles">
              {selectedSubclasses.map((subclass) => {
                const enabled = !excludedSubclasses.has(subclass.id)
                return (
                  <ClassPickerOption
                    key={subclass.id}
                    operatorClass={selectedClass}
                    label={subclass.name}
                    icon={<SubclassIcon id={subclass.id} />}
                    title={subclass.name}
                    type="button"
                    className={`operator-filter-subclass-tile${enabled ? ' is-enabled' : ''}`}
                    aria-pressed={enabled}
                    onClick={() =>
                      onChange((current) => ({
                        ...current,
                        subclass: {
                          excludedIds: withExclusion(
                            current.subclass.excludedIds,
                            subclass.id,
                            !enabled,
                          ),
                        },
                      }))
                    }
                  />
                )
              })}
            </div>
          </div>
        )}
      </fieldset>

      <fieldset className="constraint-group detail-group operator-filter-gender">
        <legend>Gender</legend>
        <div className="operator-filter-gender-options">
          {operatorGenders.map((id) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={!constraints.gender?.excludedIds.includes(id)}
                onChange={(event) => {
                  const enabled = event.currentTarget.checked
                  onChange((current) => ({
                    ...current,
                    gender: {
                      excludedIds: withExclusion(current.gender?.excludedIds ?? [], id, enabled),
                    },
                  }))
                }}
              />
              {genderLabels[id]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="constraint-group detail-group operator-filter-race">
        <legend>Race</legend>
        <div className="operator-filter-global-actions">
          <span aria-live="polite">
            {allRaceIds.filter((id) => !excludedRaces.has(id)).length} / {allRaceIds.length} races
          </span>
          <div className="operator-filter-subclass-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setRaceState(allRaceIds, true)}
            >
              All
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setRaceState(allRaceIds, false)}
            >
              None
            </button>
          </div>
        </div>
        <FilterSearch label="Search races" value={raceSearch} onChange={setRaceSearch} />
        {raceSections.every((group) => !group.matches.length) && (
          <p role="status">No matching races.</p>
        )}
        {raceSections.map(({ key, label, races, matches }) => (
          <TreeGroup
            key={key}
            label={label}
            hidden={!matches.length}
            search={query}
            selections={races.map((race) => !excludedRaces.has(race.id))}
            onChange={(enabled) =>
              setRaceState(
                races.map((race) => race.id),
                enabled,
              )
            }
          >
            {matches.map((race) => (
              <label
                className="source-check"
                key={race.id}
                title={`${race.operatorCount} operator${race.operatorCount === 1 ? '' : 's'}`}
              >
                <input
                  type="checkbox"
                  checked={!excludedRaces.has(race.id)}
                  onChange={(event) => toggleRace(race.id, event.currentTarget.checked)}
                />
                <span className={race.name.length > 14 ? 'race-long-name' : undefined}>
                  {race.name}
                </span>
              </label>
            ))}
          </TreeGroup>
        ))}
        <p className="filter-note">
          Common races have 5+ operators, Rare races have 2–4, and One-off races have 1 in the
          currently loaded dataset. Stable Race IDs remain the filter identity.
        </p>
      </fieldset>

      <fieldset className="constraint-group detail-group operator-filter-faction-filter">
        <legend>Factions</legend>
        <div className="operator-filter-global-actions">
          <label className="field operator-filter-faction-mode">
            <span>Match using</span>
            <select
              value={constraints.faction.matchMode}
              onChange={(event) =>
                onChange((current) => ({
                  ...current,
                  faction: {
                    ...current.faction,
                    matchMode: event.target.value as RandomizerConstraints['faction']['matchMode'],
                  },
                }))
              }
            >
              <option value="main">Main faction</option>
              <option value="any">Any affiliation</option>
            </select>
          </label>
          <div className="operator-filter-subclass-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setAllFactionState(true)}
            >
              All
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setAllFactionState(false)}
            >
              None
            </button>
          </div>
        </div>

        <FilterSearch label="Search factions" value={factionSearch} onChange={setFactionSearch} />
        {factionSections.every((section) => section.hidden) && (
          <p role="status">No matching factions.</p>
        )}
        <div className={factionQuery ? 'faction-tree is-searching' : 'faction-tree'}>
          {factionColumns.map((column, columnIndex) => (
            <div className="faction-column" key={columnIndex}>
              {column.map(({ parent, matches, hidden }, rowIndex) => (
                <div
                  className="faction-entry"
                  key={parent.id}
                  hidden={hidden}
                  style={{ order: rowIndex * 2 + columnIndex }}
                >
                  {parent.children.length === 0 ? (
                    <div className="source-standalone">
                      <TriStateCheckbox
                        label={
                          <strong>
                            <FactionLabel node={parent} />
                          </strong>
                        }
                        checked={!excludedFactions.has(parent.id)}
                        onChange={(enabled) => toggleFaction(parent, enabled)}
                      />
                    </div>
                  ) : (
                    <TreeGroup
                      label={parent.name}
                      customHeading={<FactionLabel node={parent} />}
                      parentEnabled={!excludedFactions.has(parent.id)}
                      selections={parent.children.map(
                        (node) => factionNodeState(node, excludedFactions).allEnabled,
                      )}
                      search={factionQuery}
                      onChange={(enabled) => toggleFaction(parent, enabled)}
                    >
                      {matches.map((node) => (
                        <TriStateCheckbox
                          key={node.id}
                          label={<FactionLabel node={node} />}
                          checked={!excludedFactions.has(node.id)}
                          onChange={(enabled) => toggleFaction(node, enabled)}
                        />
                      ))}
                    </TreeGroup>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="filter-note">
          Parent controls apply only to explicitly encoded descendants. Re-enabling a child leaves
          its parent in a mixed state while keeping that child selectable.
        </p>
      </fieldset>
    </div>
  )
}
