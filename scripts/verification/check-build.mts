import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DATA_PACKAGE_PIN } from '../../src/shared/data-package/dataPackagePin.ts'
import { digestData, readDataPackage } from '../../src/shared/data-package/dataPackageReader.ts'
import { buildArtworkInventory } from '../../src/shared/artwork/artworkInventory.ts'
import { cliOptions } from '../lib/cliOptions.ts'
import type { DataBuildInfo } from '../lib/dataPackageBundling.ts'
import { verifySmokeReport } from '../lib/verifySmokeReport.ts'

const args = process.argv.slice(2)
const { requiredPath } = cliOptions(args)
const web = args.includes('--web')
const windows = args.includes('--windows')
if (!web && !windows) throw Error('Specify --web <site directory> or --windows <smoke report>.')
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
const ref =
  process.env['GITHUB_REF_NAME'] ??
  execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim()
if (process.env['GITHUB_SHA'])
  assert.equal(revision, process.env['GITHUB_SHA'], 'Unexpected checkout revision')
const body = await readFile('resources/bundled-data/data-package.json')
assert.equal(await digestData(body), DATA_PACKAGE_PIN.artifactSha256, 'Bundled artifact digest')
const { dataset, catalogs } = await readDataPackage(body.toString('utf8'))
const expected: DataBuildInfo = {
  schemaVersion: 1,
  applicationCommit: revision,
  sourceDirty: false,
  packageId: DATA_PACKAGE_PIN.packageId,
  artifactSha256: DATA_PACKAGE_PIN.artifactSha256,
  artworkId: buildArtworkInventory(dataset, DATA_PACKAGE_PIN.packageId).artworkId,
  channel: ref === 'main' ? 'production' : 'preview',
}
if (web) {
  const root = requiredPath('--web')
  const data = join(root, 'operator-data')
  const text = async (p: string) => (await readFile(join(root, p), 'utf8')).trim()
  assert.equal(await text('source-revision.txt'), revision, 'Website source revision')
  assert.equal(await text('data-package-revision.txt'), expected.packageId, 'Website package ID')
  assert.equal(await text('artwork-revision.txt'), expected.artworkId, 'Website artwork ID')
  assert.deepEqual(
    JSON.parse(await readFile(join(data, 'data-package-build.json'), 'utf8')),
    expected,
    'Website build marker',
  )
  for (const file of [
    'data-package.json',
    'artwork-manifest.json',
    'artwork-inventory.json',
    'operators.json',
  ]) {
    const src = file === 'operators.json' ? 'operators/operators.json' : file
    const source = await readFile(join('resources/bundled-data', src))
    const published = await readFile(join(data, file))
    assert.equal(
      await digestData(published),
      await digestData(source),
      'Website bytes differ for ' + file,
    )
  }
}
if (windows) {
  const report = JSON.parse(await readFile(requiredPath('--windows'), 'utf8'))
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  verifySmokeReport(
    report,
    expected,
    version,
    dataset.operators.length,
    catalogs.map(({ region, locale, events }) => ({ region, locale, events: events.length })),
  )
}
console.log('Verified', { web, windows, ...expected })
