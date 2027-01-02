import {
  ARKNIGHTS_BUCKET_RATES,
  arknightsBucketForRarity,
  type DraftPullDistribution,
} from '../../../../../shared/draft/draftDistribution'
import { operatorRarities } from '../../../../../shared/operators/operator'

const percent = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 1,
})

export default function DraftProbabilitySummary({
  distribution,
}: {
  distribution?: DraftPullDistribution
}): React.JSX.Element {
  const buckets =
    distribution?.type === 'arknights'
      ? Object.entries(ARKNIGHTS_BUCKET_RATES).map(([id, weight]) => ({
          id,
          weight,
          rarities: operatorRarities.filter((rarity) => arknightsBucketForRarity(rarity) === id),
        }))
      : (distribution?.type === 'custom' ? distribution.buckets : []).filter(
          (bucket) => bucket.rarities.length > 0,
        )
  const totalWeight = buckets.reduce((total, bucket) => total + bucket.weight, 0)

  return (
    <section className="draft-probability-summary" aria-labelledby="draft-probability-heading">
      <h3 id="draft-probability-heading">Pull Probability</h3>
      {totalWeight > 0 ? (
        <>
          <table aria-label="Base rates per candidate">
            <thead>
              <tr>
                <th scope="col">Rarity</th>
                <th scope="col">Base Rate</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map(({ id, rarities, weight }) => (
                <tr key={id}>
                  <th scope="row">
                    {rarities.map((rarity, index) => (
                      <span key={rarity}>
                        {index > 0 && ' / '}
                        <span style={{ color: `var(--rarity-${rarity})` }}>{rarity}★</span>
                      </span>
                    ))}
                  </th>
                  <td>{percent.format(weight / totalWeight)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Base rates per candidate. Odds adjust when a rarity group has no eligible operators.
          </p>
          {distribution?.type === 'arknights' && (
            <p>
              The 6★ rate rises after 50 candidates without a 6★.
              {distribution.firstTenActualFiveStarGuarantee &&
                ' A 5★ is guaranteed in the first 10 candidates if one is eligible.'}
            </p>
          )}
        </>
      ) : (
        <p>Every eligible operator has the same chance to appear in each candidate slot.</p>
      )}
    </section>
  )
}
