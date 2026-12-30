import { operatorClasses, type OperatorClass } from '../../../../shared/operators/operator'
import type { SubclassFilterGroup } from '../../../../shared/operators/operatorFilterCatalog'
import ClassIcon from './ClassIcon'
import '../constraints/SquadConstraintEditor.css'

export function resolveSlotClassClick(
  classes: readonly OperatorClass[],
  openClass: OperatorClass | null,
  clickedClass: OperatorClass,
): { classes: OperatorClass[]; openClass: OperatorClass | null } {
  const isActive = classes.includes(clickedClass)

  if (openClass === clickedClass && isActive) {
    return {
      classes: operatorClasses.filter(
        (operatorClass) => operatorClass !== clickedClass && classes.includes(operatorClass),
      ),
      openClass: null,
    }
  }

  if (!isActive) {
    return {
      classes: operatorClasses.filter(
        (operatorClass) => operatorClass === clickedClass || classes.includes(operatorClass),
      ),
      openClass: clickedClass,
    }
  }

  return { classes: [...classes], openClass: clickedClass }
}

export default function ClassSelector({
  subclassesByClass,
  classes,
  selectedClass,
  classLabels,
  availableSubclassIds,
  allowedIds,
  classAvailability,
  operatorLocked = false,
  onClassClick,
  onSelectAll,
  onSelectNone,
}: {
  subclassesByClass: readonly SubclassFilterGroup[]
  classes: readonly OperatorClass[]
  selectedClass: OperatorClass | null
  classLabels?: Partial<Record<OperatorClass, string>>
  availableSubclassIds: ReadonlySet<string>
  allowedIds?: readonly string[]
  classAvailability?: ReadonlyMap<OperatorClass, { valid: boolean; reason: string }>
  operatorLocked?: boolean
  onClassClick: (operatorClass: OperatorClass) => void
  onSelectAll: () => void
  onSelectNone: () => void
}): React.JSX.Element {
  return (
    <div
      className="slot-constraint-class-selector"
      role="group"
      aria-label="Allowed classes and subclass parent"
    >
      <div className="slot-constraint-selector-icons">
        {subclassesByClass.map(({ operatorClass, subclasses }) => {
          const active = classes.includes(operatorClass)
          const open = !operatorLocked && selectedClass === operatorClass
          const availability = classAvailability?.get(operatorClass) ?? {
            valid: subclasses.length > 0,
            reason: '',
          }
          const disabled = !availability.valid
          const displayClass = classLabels?.[operatorClass] ?? operatorClass
          const enabledSubclassCount = subclasses.filter(
            ({ id }) =>
              availableSubclassIds.has(id) && (allowedIds === undefined || allowedIds.includes(id)),
          ).length
          const hasSubclassFilter = enabledSubclassCount < subclasses.length
          const subclassSummary = hasSubclassFilter
            ? ` · ${enabledSubclassCount} of ${subclasses.length} subclasses active`
            : ''
          const actionSummary = operatorLocked
            ? active
              ? 'Click to deactivate this class.'
              : 'Click to activate this class.'
            : open && active
              ? 'Click again to deactivate this class.'
              : active
                ? 'Click to view subclasses.'
                : 'Click to activate this class and view subclasses.'

          return (
            <button
              key={operatorClass}
              type="button"
              className={`slot-constraint-class-icon-button${active ? ' is-active' : ''}${
                open ? ' is-open' : ''
              }${!availability.valid ? ' is-unavailable' : ''}`}
              aria-pressed={active}
              aria-expanded={operatorLocked ? false : open}
              disabled={disabled}
              title={availability.reason || `${displayClass}${subclassSummary}. ${actionSummary}`}
              onClick={() => onClassClick(operatorClass)}
            >
              <ClassIcon operatorClass={operatorClass} />
              {hasSubclassFilter && (
                <span className="slot-constraint-class-subcount" aria-hidden="true">
                  {enabledSubclassCount}
                </span>
              )}
              <span className="sr-only">
                {displayClass}
                {subclassSummary}
              </span>
            </button>
          )
        })}
      </div>
      <div className="slot-constraint-selector-actions">
        <button type="button" className="quick-select" onClick={onSelectAll}>
          All
        </button>
        <button type="button" className="quick-select" onClick={onSelectNone}>
          None
        </button>
      </div>
    </div>
  )
}
