import type { ResolvedDraftConfiguration } from '../../../../../shared/draft/draft'

function delta(n: number) {
  return n > 0 ? '+' + n : String(n)
}
export function DraftStartingPoints({ points }: { points: number }) {
  return <h3 className="draft-starting-points">Starting points · {points}</h3>
}

export default function DraftEconomySummary({ rules }: { rules: ResolvedDraftConfiguration }) {
  const { economyRules: e, actionRules: a } = rules
  const rows: [string, string][] = []
  if (a.hold.enabled) rows.push(['Hold', delta(e.holdCost)], ['Hold upkeep', delta(e.holdUpkeep)])
  if (a.reroll.charges > 0) rows.push(['Reroll', '0'])
  if (a.forfeit.enabled) rows.push(['Forfeit', delta(e.forfeitRebate)])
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
