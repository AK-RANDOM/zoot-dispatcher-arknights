import type { ResolvedDraftConfiguration } from '../../../../../shared/draft/draft'

function delta(n: number) {
  return n > 0 ? '+' + n : String(n)
}
function upkeep(rule: ResolvedDraftConfiguration['economyRules']['holdUpkeep']) {
  switch (rule.mode) {
    case 'none':
      return '0'
    case 'static':
      return delta(rule.cost)
    case 'escalating':
      return delta(rule.baseCost) + ' initially, then ' + delta(rule.escalation) + ' per round'
    case 'schedule':
      return rule.costs.map(delta).join(' → ') + (rule.repeatLast ? ' (last value repeats)' : '')
  }
}
export function DraftStartingPoints({ points }: { points: number }) {
  return <h3 className="draft-starting-points">Starting points · {points}</h3>
}

export default function DraftEconomySummary({ rules }: { rules: ResolvedDraftConfiguration }) {
  const { economyRules: e, actionRules: a } = rules
  const rows: [string, string][] = []
  if (a.hold.enabled) rows.push(['Hold', delta(e.holdCost)], ['Hold upkeep', upkeep(e.holdUpkeep)])
  if (a.reroll.enabled) rows.push(['Reroll', delta(e.rerollCost)])
  if (a.forfeit.enabled) rows.push(['Forfeit', delta(e.forfeitRebate)])
  if (a.slotExpansion.enabled) rows.push(['Expand', delta(e.slotExpansionCost)])
  return (
    <section className="draft-probability-summary draft-economy-summary" aria-label="Draft economy">
      <DraftStartingPoints points={e.startingPoints} />
      <p>Positive values add points. Negative values spend points.</p>
      <table>
        <thead>
          <tr>
            <th>Action</th>
            <th>Point change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
