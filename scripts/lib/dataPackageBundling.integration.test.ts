import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { DATA_PACKAGE_PIN } from '../../src/shared/data-package/dataPackagePin'
import { dataSha256 } from '../../src/shared/data-package/dataPackageJson'
import { readDataPackage } from '../../src/shared/data-package/dataPackageReader'

describe('installed reviewed package integration', () => {
  it('matches the reviewed pin and exports the same installed roster', async () => {
    const body = await readFile('resources/bundled-data/data-package.json', 'utf8')
    expect(Buffer.byteLength(body)).toBe(DATA_PACKAGE_PIN.artifactBytes)
    expect(dataSha256(body)).toBe(DATA_PACKAGE_PIN.artifactSha256)
    const read = await readDataPackage(body)
    expect(read.artifact.manifest.packageId).toBe(DATA_PACKAGE_PIN.packageId)
    expect(read.artifact.files['operators.json']).toBe(
      await readFile('resources/bundled-data/operators/operators.json', 'utf8'),
    )
    expect(read.catalogs).toHaveLength(10)
  })
})
