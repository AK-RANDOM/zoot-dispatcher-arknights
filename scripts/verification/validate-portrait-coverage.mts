import { cliOptions } from '../lib/cliOptions.ts'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preparedArtwork } from '../lib/preparedArtwork.ts'
import { artworkAsset } from '../../src/shared/artwork/artwork.ts'
import { portraitFilename, portraitResolutionOrder } from '../../src/shared/artwork/portraits.ts'

const args = process.argv.slice(2)
const { option } = cliOptions(args)
const root = resolve(
  option(
    '--cache',
    fileURLToPath(new URL('../../resources/bundled-data/operators', import.meta.url)),
  ),
)
const { dataset, cache } = await preparedArtwork(root)
const errors: string[] = []
for (const operator of dataset.operators) {
  for (const promotion of ['e1', 'e2'] as const) {
    let found = false
    for (const phase of portraitResolutionOrder(operator.id, promotion)) {
      if (await cache.cachedImage(artworkAsset('portrait', portraitFilename(operator.id, phase)))) {
        found = true
        break
      }
    }
    if (!found) errors.push(operator.id + ': no verified ' + promotion + ' portrait or fallback')
  }
}
if (errors.length)
  throw Error(
    'Portrait coverage validation failed. Run npm run data:portraits first.\n' + errors.join('\n'),
  )
console.log('Portrait coverage valid for ' + dataset.operators.length + ' playable operators.')
