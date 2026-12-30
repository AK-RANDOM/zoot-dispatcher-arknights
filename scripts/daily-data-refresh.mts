import { producerSourceFingerprint } from './lib/dataProducerInventory.ts'
import { githubApiFetch } from './lib/githubApiFetch.ts'
import { OPERATOR_DATA_PIPELINE_VERSION } from '../src/shared/operators/operator.ts'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import * as fs from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DATA_PACKAGE_PIN } from '../src/shared/data-package/dataPackagePin.ts'
import { ARTWORK_SOURCE } from '../src/shared/artwork/artworkSources.ts'
import {
  validateArtworkManifest,
  validateArtworkPointer,
} from '../src/shared/artwork/artworkManifest.ts'
import { requiredOperatorArtwork } from '../src/shared/artwork/artworkRequirements.ts'
import { fetchLatestDataPackageSources } from '../src/shared/data-pipeline/dataPackageInputs.ts'
import { canonicalPackageJson, dataSha256 } from '../src/shared/data-package/dataPackageJson.ts'
import {
  publishPreparedData,
  readDataPackageDirectory,
} from '../src/shared/data-package/dataPackageDistribution.ts'
import type {
  DataPackageArtifact,
  DataPackageInputSnapshot,
} from '../src/shared/data-package/dataPackage.ts'
import {
  assertCleanCheckout,
  commitDataChanges,
  dataSelectionPaths,
  branchFilePath,
  git,
  publishedDatesChanged,
  pushDataCommits,
  readDataSelection,
  writeDataSelection,
  validateCandidateOnGitHub,
  fetchArtworkRevision,
  readArtworkSelection,
  validateArtworkAdvance,
  writeArtworkRevision,
  artworkSyncSince,
  waitForArtworkMirror,
} from './lib/dailyDataRefresh.ts'

const mainRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
function option(name: string): string {
  const index = args.indexOf(name)
  if (index < 0 || !args[index + 1] || args[index + 1].startsWith('--'))
    throw new Error(`${name} needs a path`)
  return resolve(args[index + 1])
}
function runNode(root: string, script: string, args: string[]) {
  const result = spawnSync(
    process.execPath,
    ['--experimental-transform-types', join(root, script), ...args],
    {
      cwd: root,
      stdio: 'inherit',
      windowsHide: true,
    },
  )
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${script} failed (${result.status}).`)
}

async function main() {
  if (args.includes('--help')) {
    console.log(
      'From an isolated main checkout: daily-data-refresh.mts --dev <clean dev checkout> --store <clean codex/data-packages checkout> [--push]. Default: dry run, no commits or remote changes.',
    )
    return
  }
  const devRoot = option('--dev'),
    store = option('--store')
  if (new Set([mainRoot, devRoot, store]).size !== 3)
    throw new Error('Three separate checkouts are required.')
  const targets = [
    { root: mainRoot, branch: 'main' },
    { root: devRoot, branch: 'dev' },
    { root: store, branch: 'codex/data-packages' },
  ]
  const origin = git(mainRoot, ['remote', 'get-url', 'origin'])
  for (const { root, branch } of targets) {
    assertCleanCheckout(root)
    if (git(root, ['branch', '--show-current']) !== branch)
      throw new Error(`Expected ${branch} checkout.`)
    if (git(root, ['remote', 'get-url', 'origin']) !== origin)
      throw new Error('Checkouts must share one origin.')
  }
  const parents = targets.map(({ root }) => git(root, ['rev-parse', 'HEAD']))
  if (args.includes('--push') || process.env['REQUIRE_ARTWORK_SYNC'] === 'true') {
    const since = artworkSyncSince(process.env['ARTWORK_SCHEDULE'])
    console.log(`Waiting for a successful zoot-artwork main sync started since ${since}.`)
    console.log('For manual updates, run AK-RANDOM/zoot-artwork sync.yml on main first.')
    await waitForArtworkMirror({ since })
  }
  const output = join(mainRoot, '.tmp/daily-data-refresh')
  await fs.mkdir(output, { recursive: true })
  // Exact pinned main data supplies the previous successful inputs; no moving channel fallback.
  const previousPath = join(output, 'previous-inputs.json')
  runNode(mainRoot, 'scripts/install-data-package.mts', [
    '--store',
    store,
    '--producer-snapshot',
    previousPath,
    '--skip-ui-assets',
  ])
  const previous = JSON.parse(await fs.readFile(previousPath, 'utf8')) as DataPackageInputSnapshot
  const [sources, artworkRevision] = await Promise.all([
    fetchLatestDataPackageSources(githubApiFetch(process.env['GH_TOKEN'])),
    fetchArtworkRevision(ARTWORK_SOURCE.repository),
  ])
  // Always check PRTS too: its dates can change without either GitHub head changing.
  const datesChanged = await publishedDatesChanged(previous)
  const previousArtifact = JSON.parse(
    await fs.readFile(join(mainRoot, 'resources/bundled-data/data-package.json'), 'utf8'),
  ) as DataPackageArtifact
  const producerSourceSha256 = await producerSourceFingerprint(mainRoot)
  const normalizationChanged =
    previousArtifact.manifest.normalization.producerSourceSha256 !== producerSourceSha256 ||
    previousArtifact.manifest.normalization.operatorPipelineVersion !==
      OPERATOR_DATA_PIPELINE_VERSION
  const sourceChanged =
    normalizationChanged ||
    datesChanged ||
    sources.gamedataCommit !== previous.sources.gamedataCommit ||
    sources.releaseMetadataCommit !== previous.sources.releaseMetadataCommit
  const mainPaths = await dataSelectionPaths(mainRoot)
  const devPaths = await dataSelectionPaths(devRoot)
  const devPinSource = await fs.readFile(join(devRoot, devPaths.data), 'utf8')
  const devSelection = readDataSelection(devPinSource)
  const devArtwork = readArtworkSelection(
    await fs.readFile(join(devRoot, devPaths.artwork), 'utf8'),
  )
  if (devArtwork.repository !== ARTWORK_SOURCE.repository)
    throw new Error('Target branch uses a different artwork repository.')
  const artworkChanged =
    artworkRevision !== ARTWORK_SOURCE.revision || artworkRevision !== devArtwork.revision
  const metadataChanged = sourceChanged || devSelection.packageId !== DATA_PACKAGE_PIN.packageId
  if (!metadataChanged && !artworkChanged) {
    const report = {
      checkedAt: new Date().toISOString(),
      outcome: 'up-to-date',
      sourceChanged,
      normalizationChanged,
      metadataChanged,
      artworkChanged,
      artwork: {
        repository: ARTWORK_SOURCE.repository,
        revision: artworkRevision,
      },
      selection: readDataSelection(await fs.readFile(join(mainRoot, mainPaths.data), 'utf8')),
      parents: Object.fromEntries(targets.map(({ branch }, i) => [branch, parents[i]])),
      mode: args.includes('--push') ? 'publish' : 'dry-run',
    }
    await fs.writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2))
    console.log('No changed metadata or artwork selection; no build, commits, or publication.')
    console.log(JSON.stringify(report, null, 2))
    return
  }
  await validateArtworkAdvance(
    ARTWORK_SOURCE.repository,
    [ARTWORK_SOURCE.revision, devArtwork.revision],
    artworkRevision,
  )
  const preparedRoot = join(output, 'prepared')
  if (sourceChanged)
    runNode(mainRoot, 'scripts/build-data-package.mts', [
      '--online',
      '--previous-snapshot',
      previousPath,
      '--output',
      preparedRoot,
    ])
  const artifact: DataPackageArtifact = sourceChanged
    ? await readDataPackageDirectory(join(preparedRoot, 'package'))
    : JSON.parse(
        await fs.readFile(join(mainRoot, 'resources/bundled-data/data-package.json'), 'utf8'),
      )
  const snapshot = sourceChanged
    ? (JSON.parse(
        await fs.readFile(join(preparedRoot, 'capture/snapshot.json'), 'utf8'),
      ) as DataPackageInputSnapshot)
    : previous
  // Upstream may advance between the two daily jobs. Never activate metadata whose
  // required images have not yet been mirrored; retry on the next scheduled run.
  const mirrorBase = `https://raw.githubusercontent.com/${ARTWORK_SOURCE.repository}`
  const getJson = async (url: string) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) })
    if (!response.ok) throw new Error(`Artwork coverage request failed (${response.status}).`)
    return response.json()
  }
  const pointer = validateArtworkPointer(
    await getJson(`${mirrorBase}/${artworkRevision}/current.json`),
  )
  const mirror = await validateArtworkManifest(
    await getJson(`${mirrorBase}/${pointer.revision}/manifest.json`),
  )
  if (mirror.manifestId !== pointer.manifestId)
    throw new Error('Artwork coverage snapshot mismatch.')
  const absent = requiredOperatorArtwork(JSON.parse(artifact.files['operators.json'])).filter(
    (key) => !mirror.assets[key],
  )
  if (absent.length) throw new Error(`Metadata requires unmirrored artwork: ${absent.join(', ')}`)
  // Check each target using its OWN current reader and previous roster, before publishing anything.
  for (const { root } of targets.slice(0, 2)) {
    runNode(root, 'scripts/install-data-package.mts', ['--store', store, '--skip-ui-assets'])
    const { DATA_PACKAGE_PIN: pin } = await import(
      pathToFileURL(join(root, (await dataSelectionPaths(root)).data)).href
    )
    if (pin.baseUrl !== DATA_PACKAGE_PIN.baseUrl)
      throw new Error('Target branch uses a different metadata feed.')
    const old = JSON.parse(
      await fs.readFile(join(root, 'resources/bundled-data/data-package.json'), 'utf8'),
    )
    if (Date.parse(artifact.manifest.generatedAt) < Date.parse(old.manifest.generatedAt))
      throw new Error('Refusing to replace a branch with older metadata.')
    const reader = await import(
      pathToFileURL(
        join(
          root,
          await branchFilePath(
            root,
            'src/shared/data-package/dataPackageReader.ts',
            'src/shared/dataPackageReader.ts',
          ),
        ),
      ).href
    )
    await reader.readDataPackage(artifact)
    const validator = await import(
      pathToFileURL(
        join(
          root,
          await branchFilePath(
            root,
            'src/shared/data-package/dataPackageValidationNode.ts',
            'src/shared/dataPackageValidationNode.ts',
          ),
        ),
      ).href
    )
    const validation = validator.validatePreparedDataPackage(
      artifact,
      JSON.parse(old.files['operators.json']),
    )
    if (!validation.valid)
      throw new Error(`Target package validation failed: ${validation.errors.join('; ')}`)
  }
  const body = canonicalPackageJson(artifact)
  const selection = {
    packageId: artifact.manifest.packageId as string,
    artifactSha256: dataSha256(body),
    artifactBytes: Buffer.byteLength(body),
    snapshotSha256: dataSha256(canonicalPackageJson(snapshot)),
  }
  const report = {
    checkedAt: new Date().toISOString(),
    outcome: 'updates-available',
    sourceChanged,
    normalizationChanged,
    metadataChanged,
    artworkChanged,
    artwork: {
      repository: ARTWORK_SOURCE.repository,
      revision: artworkRevision,
    },
    selection,
    operatorCount: JSON.parse(artifact.files['operators.json']).operators.length,
    parents: Object.fromEntries(targets.map(({ branch }, i) => [branch, parents[i]])),
    mode: args.includes('--push') ? 'publish' : 'dry-run',
  }
  await fs.writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
  if (!args.includes('--push')) return

  const token = process.env['GH_TOKEN'] ?? ''
  const repository = process.env['GITHUB_REPOSITORY'] ?? ''
  if (!token || repository !== 'AK-RANDOM/zoot-dispatcher-arknights')
    throw new Error('Publication requires the repository workflow token and repository context.')

  // First retain channel bytes so uploading immutable archives cannot activate the candidate.
  const oldPointers = await Promise.all(
    ['preview', 'production'].map((channel) =>
      fs.readFile(join(store, 'channels', `${channel}.json`)),
    ),
  )
  for (const channel of ['preview', 'production'] as const) {
    if (!metadataChanged) continue
    const pointerPath = join(store, 'channels', `${channel}.json`)
    const current = JSON.parse(await fs.readFile(pointerPath, 'utf8'))
    if (current.packageId === selection.packageId) continue
    if (sourceChanged) {
      await publishPreparedData({
        preparedRoot,
        store,
        channel,
        expectedPackageId: selection.packageId,
        confirmProduction: channel === 'production' ? selection.packageId : undefined,
      })
    } else {
      const { advanceDataChannel } =
        await import('../src/shared/data-package/dataPackageDistribution.ts')
      await advanceDataChannel({
        store,
        channel,
        packageId: selection.packageId,
        confirmProduction: channel === 'production' ? selection.packageId : undefined,
      })
    }
  }
  await writeDataSelection(mainRoot, selection)
  await writeDataSelection(devRoot, selection)
  await writeArtworkRevision(mainRoot, ARTWORK_SOURCE.repository, artworkRevision)
  await writeArtworkRevision(devRoot, ARTWORK_SOURCE.repository, artworkRevision)
  const message = `Update game data ${selection.packageId.slice(7, 19)} / artwork ${artworkRevision.slice(0, 12)}`
  const digest = selection.packageId.slice(7)
  const mainAllowed = [mainPaths.data, mainPaths.artwork]
  const devAllowed = [devPaths.data, devPaths.artwork]
  const feedAllowed = [
    `packages/${digest}/package.json.gz`,
    `packages/${digest}/snapshot.json`,
    'channels/preview.json',
    'channels/production.json',
  ]
  const newPointers = await Promise.all(
    ['preview', 'production'].map((channel) =>
      fs.readFile(join(store, 'channels', `${channel}.json`)),
    ),
  )
  for (const [i, channel] of ['preview', 'production'].entries())
    await fs.writeFile(join(store, 'channels', `${channel}.json`), oldPointers[i])
  // CI's pinned installer needs the immutable archive, but neither active channel advances yet.
  const archiveCommit = metadataChanged
    ? commitDataChanges(
        store,
        parents[2],
        feedAllowed.slice(0, 2),
        `Stage metadata archive ${digest.slice(0, 12)}`,
      )
    : parents[2]
  if (metadataChanged)
    git(store, ['push', 'origin', `${archiveCommit}:refs/heads/codex/data-packages`])
  const mainCommit = commitDataChanges(mainRoot, parents[0], mainAllowed, message)
  const devCommit = commitDataChanges(devRoot, parents[1], devAllowed, message)
  const candidateBranch = `codex/daily-data-${randomUUID()}`
  git(mainRoot, ['push', 'origin', `${mainCommit}:refs/heads/${candidateBranch}`])
  try {
    console.log('Waiting for the existing CI validate job on the isolated main data candidate.')
    await validateCandidateOnGitHub({
      repository,
      token,
      branch: candidateBranch,
      commit: mainCommit,
    })
    for (const [i, channel] of ['preview', 'production'].entries())
      await fs.writeFile(join(store, 'channels', `${channel}.json`), newPointers[i])
    const feedCommit = commitDataChanges(store, archiveCommit, feedAllowed.slice(2), message)
    const commits = [mainCommit, devCommit, feedCommit]
    pushDataCommits(
      mainRoot,
      targets
        .map((target, i) => ({ ...target, commit: commits[i] }))
        .filter((target) => metadataChanged || target.branch !== 'codex/data-packages'),
    )
  } finally {
    // Only delete the exact unique temporary ref we created; never force an application branch.
    try {
      git(mainRoot, [
        'push',
        `--force-with-lease=refs/heads/${candidateBranch}:${mainCommit}`,
        'origin',
        `:refs/heads/${candidateBranch}`,
      ])
    } catch {
      console.warn(`Temporary candidate branch retained: ${candidateBranch}`)
    }
  }
  console.log('Published data and independent main/dev pin commits atomically.')
}

main().catch(async (error: unknown) => {
  console.error(error)
  const output = join(mainRoot, '.tmp/daily-data-refresh')
  try {
    await fs.mkdir(output, { recursive: true })
    let previousReport: Record<string, unknown> = {}
    try {
      previousReport = JSON.parse(await fs.readFile(join(output, 'report.json'), 'utf8'))
    } catch {
      /* failure before the normal report was prepared */
    }
    await fs.writeFile(
      join(output, 'report.json'),
      JSON.stringify(
        {
          ...previousReport,
          checkedAt: new Date().toISOString(),
          outcome: 'failed',
          mode: args.includes('--push') ? 'publish' : 'dry-run',
          error: error instanceof Error ? error.message : String(error),
        },
        null,
        2,
      ),
    )
  } catch {
    /* keep the original failure in the Actions log */
  }
  process.exitCode = 1
})
