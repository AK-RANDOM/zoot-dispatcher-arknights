import { useMemo, useState } from 'react'
import {
  getDraftOperatorCostWithConfiguration,
  type ResolvedDraftConfiguration,
} from '../../../../../shared/draft/draft'
import { operatorRarities, type Operator } from '../../../../../shared/operators/operator'
import { draftEconomyValue, draftPointDeltaLabel, sixStarStartingPrice } from './draftPresentation'
import { DraftStartingPoints } from './DraftEconomySummary'
import CurateOperatorList, {
  type SetupOperatorGroup,
} from '../../operators/curate/CurateOperatorList'

function displayedRarityPrice(rarity: Operator['rarity'], rules: ResolvedDraftConfiguration) {
  return rarity === 6 ? sixStarStartingPrice : (rules.economyRules.rarityCosts[rarity] ?? 0)
}

export function groupOperatorsByPrice(
  operators: readonly Operator[],
  rules: ResolvedDraftConfiguration,
  nonStandardOnly = true,
): SetupOperatorGroup[] {
  const groups = new Map<number, Operator[]>()
  for (const operator of operators) {
    const delta = getDraftOperatorCostWithConfiguration(operator, rules)
    if (nonStandardOnly && delta === displayedRarityPrice(operator.rarity, rules)) continue
    const members = groups.get(delta)
    if (members) members.push(operator)
    else groups.set(delta, [operator])
  }
  return [...groups]
    .sort(([a], [b]) => a - b)
    .map(([delta, members]) => ({
      label: draftPointDeltaLabel(delta),
      headingClass: 'draft-operator-price--' + draftEconomyValue(delta).tone,
      operators: members.sort((a, b) => a.name.localeCompare(b.name)),
    }))
}

export default function DraftOperatorPrices({
  operators,
  rules,
}: {
  operators: readonly Operator[]
  rules: ResolvedDraftConfiguration
}) {
  const [nonStandardOnly, setNonStandardOnly] = useState(true)
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase()
  const groups = useMemo(
    () =>
      groupOperatorsByPrice(
        query ? operators.filter((op) => op.name.toLocaleLowerCase().includes(query)) : operators,
        rules,
        nonStandardOnly,
      ),
    [operators, rules, query, nonStandardOnly],
  )
  return (
    <section className="draft-operator-prices" aria-label="Operator Price">
      <DraftStartingPoints points={rules.economyRules.startingPoints} />
      <dl className="draft-base-prices" aria-label="Base price by rarity">
        {[...operatorRarities].reverse().map((rarity) => {
          const delta = displayedRarityPrice(rarity, rules)
          return (
            <div key={rarity} data-rarity={rarity}>
              <dt>{rarity}★</dt>
              <dd
                className={'draft-operator-price--' + draftEconomyValue(delta).tone}
                title={draftPointDeltaLabel(delta)}
              >
                {delta === 0 ? 'Free' : delta > 0 ? '+' + delta : delta}
              </dd>
            </div>
          )
        })}
      </dl>
      <div className="draft-price-filters">
        <label className="field">
          <input
            aria-label="Search operators"
            placeholder="Search operators"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="dispatch-setup__checkbox">
          <input
            type="checkbox"
            checked={nonStandardOnly}
            onChange={(event) => setNonStandardOnly(event.target.checked)}
          />
          Non-standard price only
        </label>
      </div>
      <CurateOperatorList
        key={`${nonStandardOnly}-${query}`}
        label="Operators by base price"
        groups={groups}
        empty={
          query
            ? 'No matching operators.'
            : nonStandardOnly
              ? 'All eligible operators use standard prices.'
              : 'No eligible operators.'
        }
      />
    </section>
  )
}
