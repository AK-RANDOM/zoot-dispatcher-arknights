import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  PRODUCER_FILES,
  producerSourceFingerprint,
  producerSourceInventory,
} from './dataProducerInventory'
import { canonicalPackageJson, dataSha256 } from '../../src/shared/data-package/dataPackageJson'
import { DATA_PIN_PATH, ARTWORK_PIN_PATH } from './dailyDataRefresh'

describe('producer provenance and refresh paths', () => {
  it('fingerprints every transitive producer source after relocation', async () => {
    const inventory = PRODUCER_FILES
    expect(inventory).toHaveLength(25)
    expect(await producerSourceFingerprint('.')).toBe(
      dataSha256(canonicalPackageJson(await producerSourceInventory('.'))),
    )
    expect(readFileSync('scripts/daily-data-refresh.mts', 'utf8')).toContain(
      'normalization.producerSourceSha256 !== producerSourceSha256',
    )
    expect(new Set(inventory).size).toBe(inventory.length)
    const expected = new Set(inventory.map((path) => resolve(path)))
    for (const path of expected) {
      const source = readFileSync(path, 'utf8')
      for (const match of source.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)) {
        const dependency = resolve(dirname(path), match[1])
        expect(
          expected.has(dependency.endsWith('.ts') ? dependency : dependency + '.ts'),
          `${path} imports ${match[1]}`,
        ).toBe(true)
      }
    }
    expect(DATA_PIN_PATH).toBe('src/shared/data-package/dataPackagePin.ts')
    expect(ARTWORK_PIN_PATH).toBe('src/shared/artwork/artworkSources.ts')
    expect(readFileSync(DATA_PIN_PATH, 'utf8')).toContain('DATA_PACKAGE_PIN')
    expect(readFileSync(ARTWORK_PIN_PATH, 'utf8')).toContain('ARTWORK_SOURCE')
  })
})
