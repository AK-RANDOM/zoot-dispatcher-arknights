import { resolveDraftConfiguration } from '../../../../../shared/draft/draft'
import type { DraftRulebook } from '../../../../../shared/draft/draftRulebook'

export default function DraftFeatureSummary({ rulebook }: { rulebook: DraftRulebook }) {
  const {
    actionRules: actions,
    economyRules: economy,
    maxRounds,
  } = resolveDraftConfiguration(rulebook.generalRules)
  const features: [string, string][] = []
  const points = (delta: number) =>
    economy.enabled && delta ? ' (' + (delta > 0 ? '+' : '') + delta + ' points)' : ''
  if (economy.enabled)
    features.push([
      'Economy',
      'Start with ' + economy.startingPoints + ' points. Picks can cost or earn points.',
    ])
  if (maxRounds != null)
    features.push(['Round limit', 'Finish your squad within ' + maxRounds + ' rounds.'])
  if (actions.forfeit.enabled) features.push(['Capacity', 'Start with 12 permanent slots.'])
  if (actions.hold.enabled)
    features.push([
      'Hold' + points(economy.holdCost),
      'End the round and save an operator for later.' +
        (economy.enabled && economy.holdUpkeep
          ? ' Keeping them costs ' +
            Math.abs(economy.holdUpkeep) +
            ' point on each other Pick or Forfeit.'
          : ''),
    ])
  if (actions.forfeit.enabled)
    features.push([
      'Forfeit' + points(economy.forfeitRebate),
      'End the round and lose one open squad slot for the rest of this Draft.',
    ])
  if (actions.reroll.charges > 0)
    features.push([
      'Reroll',
      'Replace the offer without ending the round. Up to ' + actions.reroll.charges + ' per draft.',
    ])
  if (!features.length) return null
  return (
    <section className="draft-features" aria-label="Additional Features">
      <h3>Additional Features</h3>
      <table aria-label="Additional Features">
        <thead>
          <tr>
            <th scope="col">Feature</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {features.map(([name, info]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{info}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
