import { buildArtworkInventory } from '../../src/shared/artwork/artworkInventory.ts'
import type { OperatorDataset } from '../../src/shared/operators/operator.ts'
import * as fs from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { DATA_PACKAGE_PIN } from '../../src/shared/data-package/dataPackagePin.ts'
import type { DataPackageInputSnapshot } from '../../src/shared/data-package/dataPackage.ts'
import type { DataPackageChannelName } from '../../src/shared/data-package/dataPackage.ts'
import {
  packageDigest,
  parseDataPackageArtifact,
  validatePublishedSnapshot,
} from '../../src/shared/data-package/dataPackageDistribution.ts'
import { canonicalPackageJson, dataSha256 } from '../../src/shared/data-package/dataPackageJson.ts'

export interface DataBuildInfo {
  schemaVersion: 1
  applicationCommit: string
  sourceDirty: boolean
  packageId: string
  artifactSha256: string
  channel: DataPackageChannelName
  artworkId: string
}

export interface DataPackageBuildOptions {
  store?: string
  fetchImpl?: typeof fetch
  producerSnapshotPath?: string
  pin?: typeof DATA_PACKAGE_PIN
}

async function selectedBody(
  projectRoot: string,
  kind: 'package' | 'snapshot',
  options: DataPackageBuildOptions,
) {
  const pin = options.pin ?? DATA_PACKAGE_PIN
  const digest = packageDigest(pin.packageId)
  const expectedHash = kind === 'package' ? pin.artifactSha256 : pin.snapshotSha256
  const filename = kind === 'package' ? 'package.json.gz' : 'snapshot.json'
  const relativePath = `packages/${digest}/${filename}`
  const verify = (bytes: Uint8Array) => {
    const body =
      kind === 'package'
        ? gunzipSync(bytes, { maxOutputLength: 16 * 1024 * 1024 }).toString('utf8')
        : Buffer.from(bytes).toString('utf8')
    if (
      dataSha256(body) !== expectedHash ||
      (kind === 'package' && Buffer.byteLength(body) !== pin.artifactBytes)
    )
      throw new Error(`Pinned ${kind} checksum/size mismatch.`)
    return body
  }
  if (options.store) return verify(await fs.readFile(join(resolve(options.store), relativePath)))
  const cache = join(projectRoot, 'resources', 'cache', 'data-packages', digest, filename)
  try {
    return verify(await fs.readFile(cache))
  } catch {
    /* Re-fetch this exact version; never select another version. */
  }
  const response = await (options.fetchImpl ?? fetch)(new URL(relativePath, pin.baseUrl), {
    signal: AbortSignal.timeout(120_000),
  })
  if (!response.ok) throw new Error(`Pinned ${kind} download failed (${response.status}).`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  const body = verify(bytes)
  await fs.mkdir(dirname(cache), { recursive: true })
  await fs.writeFile(cache, bytes)
  return body
}

async function atomicWrite(path: string, body: string) {
  await fs.mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${randomUUID()}.partial`
  await fs.writeFile(temporary, body, { flag: 'wx' })
  await fs.rename(temporary, path)
}

export async function bundleSelectedData(
  projectRoot: string,
  options: DataPackageBuildOptions = {},
): Promise<DataBuildInfo> {
  const pin = options.pin ?? DATA_PACKAGE_PIN
  const body = await selectedBody(projectRoot, 'package', options)
  const artifact = parseDataPackageArtifact(body, pin.packageId)
  let snapshotBody: string | undefined
  if (options.producerSnapshotPath) {
    snapshotBody = await selectedBody(projectRoot, 'snapshot', options)
    validatePublishedSnapshot(JSON.parse(snapshotBody) as DataPackageInputSnapshot, artifact)
  }
  const applicationCommit = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: projectRoot,
    encoding: 'utf8',
  }).trim()
  const sourceDirty = !!execFileSync('git', ['status', '--porcelain'], {
    cwd: projectRoot,
    encoding: 'utf8',
  }).trim()
  const ref =
    process.env['GITHUB_REF_NAME'] ??
    execFileSync('git', ['branch', '--show-current'], {
      cwd: projectRoot,
      encoding: 'utf8',
    }).trim()
  const requestedChannel =
    process.env['AKR_DATA_CHANNEL'] ?? (ref === 'main' && !sourceDirty ? 'production' : 'preview')
  if (requestedChannel !== 'preview' && requestedChannel !== 'production')
    throw new Error('Unknown build data channel.')
  const info: DataBuildInfo = {
    schemaVersion: 1,
    applicationCommit,
    sourceDirty,
    packageId: pin.packageId,
    artifactSha256: pin.artifactSha256,
    channel: requestedChannel,
    artworkId: buildArtworkInventory(
      JSON.parse(artifact.files['operators.json']) as OperatorDataset,
      pin.packageId,
    ).artworkId,
  }
  const bundled = join(projectRoot, 'resources', 'bundled-data')
  await atomicWrite(join(bundled, 'data-package.json'), body)
  await atomicWrite(
    join(bundled, 'artwork-inventory.json'),
    canonicalPackageJson(
      buildArtworkInventory(
        JSON.parse(artifact.files['operators.json']) as OperatorDataset,
        pin.packageId,
      ),
    ),
  )
  await atomicWrite(join(bundled, 'operators', 'operators.json'), artifact.files['operators.json'])
  await atomicWrite(join(bundled, 'data-package-build.json'), canonicalPackageJson(info))
  if (options.producerSnapshotPath && snapshotBody)
    await atomicWrite(resolve(projectRoot, options.producerSnapshotPath), snapshotBody)
  return info
}
