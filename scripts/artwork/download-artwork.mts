import { cliOptions } from '../lib/cliOptions.ts'
import { preparedArtwork } from '../lib/preparedArtwork.ts'
import { resolve } from 'node:path'
import { enumerateArtwork } from '../../src/shared/artwork/artwork.ts'

const args = process.argv.slice(2)
const { option: value } = cliOptions(args)
const root = resolve(value('--cache', 'resources/bundled-data/operators'))
const kind = value('--kind', 'all')
if (!['avatar', 'portrait', 'all'].includes(kind))
  throw new Error('Choose --kind avatar, portrait or all.')
const { dataset, cache, variants } = await preparedArtwork(root)
const assets = enumerateArtwork(dataset, variants).filter(
  (asset) => kind === 'all' || asset.kind === kind,
)
const controller = new AbortController()
process.once('SIGINT', () => controller.abort())
try {
  const result = await cache.download(assets, {
    signal: controller.signal,
    onProgress: (counts) => process.stdout.write(`\rArtwork ${counts.completed}/${counts.total}`),
  })
  process.stdout.write('\n')
  console.log(JSON.stringify(result, null, 2))
  if (result.failed) process.exitCode = 1
} catch (error) {
  if (!controller.signal.aborted) throw error
  console.log('\nPaused; completed files have been kept.')
  process.exitCode = 130
}
