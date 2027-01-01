import { resolveDraftConfiguration } from '../../../../../shared/draft/draft'
import type { DraftRulebook } from '../../../../../shared/draft/draftRulebook'

export default function DraftFeatureSummary({ rulebook }: { rulebook: DraftRulebook }) {
  const {
    actionRules: actions,
    capacityRules: capacity,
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
  if (capacity.enabled)
    features.push([
      'Capacity',
      'Start with ' +
        capacity.startingActiveSlots +
        ' permanent slots' +
        (capacity.overflowSlots
          ? ' and ' +
            capacity.overflowSlots +
            ' Overflow slot' +
            (capacity.overflowSlots === 1 ? '' : 's')
          : '') +
        '.',
    ])
  if (actions.hold.enabled)
    features.push([
      'Hold' + points(economy.holdCost),
      'End the round and save an operator for later.' +
        (economy.enabled && economy.holdUpkeep.mode !== 'none'
          ? economy.holdUpkeep.mode === 'static' && economy.holdUpkeep.includeForfeit
            ? ' Keeping them costs ' +
              Math.abs(economy.holdUpkeep.cost) +
              ' point on each other Pick or Forfeit.'
            : ' Keeping them on hold can cost extra points.'
          : ''),
    ])
  if (actions.forfeit.enabled)
    features.push([
      'Forfeit' + points(economy.forfeitRebate),
      capacity.enabled
        ? 'End the round and lose one open squad slot for the rest of this Draft.'
        : 'End the round without picking an operator.',
    ])
  if (actions.reroll.enabled) {
    const { perDraftLimit, cooldownRounds } = actions.reroll
    features.push([
      'Reroll' + points(economy.rerollCost),
      'Replace the offer without ending the round.' +
        (perDraftLimit != null ? ' Up to ' + perDraftLimit + ' per draft.' : '') +
        (cooldownRounds ? ' Cooldown of ' + cooldownRounds + ' rounds.' : ''),
    ])
  }
  if (actions.slotExpansion.enabled)
    features.push([
      'Expand' + points(economy.slotExpansionCost),
      'Unlock a permanent slot without ending the round. Maximum of ' +
        capacity.maxActiveSlots +
        ' permanent slots.',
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
