import type { Operator } from '../../../../../shared/operators/operator'
import ClassIcon from '../../../components/common/ClassIcon'
import CompactOperatorAvatar from '../../../components/operators/CompactOperatorAvatar'
import './CurateOperatorList.css'

export interface SetupOperatorGroup {
  label?: string
  operators: readonly Operator[]
  rarity?: number
  headingClass?: string
}

export default function CurateOperatorList({
  label,
  groups,
  empty,
  hint,
}: {
  label: string
  groups: SetupOperatorGroup[]
  empty: string
  hint?: string
}) {
  return (
    <div className="setup-operator-list" tabIndex={0} role="region" aria-label={label}>
      {!groups.length ? <p>{empty}</p> : hint && <p>{hint}</p>}
      {groups.map(({ label, operators, rarity, headingClass }) => (
        <section key={label ?? 'all'} data-rarity={rarity}>
          {label && (
            <h3>
              <span className={headingClass}>{label}</span> ({operators.length})
            </h3>
          )}
          <ul>
            {operators.map((operator) => (
              <li key={operator.id}>
                <span className="setup-operator-avatar" aria-hidden="true">
                  <CompactOperatorAvatar operator={operator} />
                </span>
                <ClassIcon operatorClass={operator.class} variant="simple" />
                <span>{operator.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
