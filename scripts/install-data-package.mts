import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { bundleSelectedData } from './lib/dataPackageBundling.ts'
import { ARTWORK_SOURCE } from '../src/shared/artwork/artworkSources.ts'
import {
  ARTWORK_MIRROR_BASE,
  validateArtworkManifest,
  validateArtworkPointer,
} from '../src/shared/artwork/artworkManifest.ts'
import { mkdir, writeFile } from 'node:fs/promises'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
function option(name: string): string | undefined {
  const index = args.indexOf(name)
  if (index < 0) return undefined
  if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error(`${name} needs a value`)
  return args[index + 1]
}
async function main() {
  const info = await bundleSelectedData(root, {
    store: option('--store') ?? process.env['AKR_DATA_STORE'],
    producerSnapshotPath: option('--producer-snapshot'),
  })
  if (!args.includes('--skip-ui-assets')) {
    const response = await fetch(`${ARTWORK_MIRROR_BASE}/${ARTWORK_SOURCE.revision}/current.json`, {
      signal: AbortSignal.timeout(60_000),
    })
    if (!response.ok) throw new Error('Pinned artwork mirror manifest is unavailable.')
    const pointer = validateArtworkPointer(await response.json())
    const manifestResponse = await fetch(
      `${ARTWORK_MIRROR_BASE}/${pointer.revision}/manifest.json`,
      { signal: AbortSignal.timeout(60_000) },
    )
    if (!manifestResponse.ok) throw new Error('Pinned artwork snapshot unavailable.')
    const manifest = await validateArtworkManifest(await manifestResponse.json())
    if (manifest.manifestId !== pointer.manifestId)
      throw new Error('Pinned artwork snapshot mismatch.')
    manifest.mirrorRevision = pointer.revision
    await mkdir(join(root, 'resources/bundled-data'), { recursive: true })
    await writeFile(
      join(root, 'resources/bundled-data/artwork-manifest.json'),
      JSON.stringify(manifest),
    )
    const result = spawnSync(
      process.execPath,
      [
        '--experimental-transform-types',
        join(root, 'scripts/update-operator-data.mts'),
        '--ui-assets-only',
      ],
      { cwd: root, stdio: 'inherit', windowsHide: true },
    )
    if (result.status !== 0)
      throw new Error('UI asset preparation failed; the build must not be published.')
  }
  console.log(JSON.stringify(info, null, 2))
}
main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
