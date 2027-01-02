import assert from 'node:assert/strict'
import type { DataBuildInfo } from './dataPackageBundling.ts'

type CatalogCount = { region: string; locale: string; events: number }
interface SmokeReport {
  packaged: boolean
  version: string
  build: DataBuildInfo
  artworkId: string
  info: { origin: string; operatorCount: number; packageId: string }
  operators: number
  catalogs: CatalogCount[]
}

export function verifySmokeReport(
  report: SmokeReport,
  expected: DataBuildInfo,
  version: string,
  operatorCount: number,
  catalogs: CatalogCount[],
) {
  assert.equal(report.packaged, true, 'Expected a packaged executable')
  assert.equal(report.version, version, 'Windows app version')
  assert.deepEqual(report.build, expected, 'Windows build marker')
  assert.equal(report.artworkId, expected.artworkId, 'Installed artwork inventory')
  assert.equal(report.info.origin, 'bundled', 'Smoke profile must start with the bundled data')
  assert.equal(report.info.packageId, expected.packageId, 'Installed package')
  assert.equal(report.info.operatorCount, operatorCount, 'Reported roster size')
  assert.equal(report.operators, operatorCount, 'Loaded roster size')
  const counts = (items: CatalogCount[]) =>
    items.map(({ region, locale, events }) => [region, locale, events] as const).sort()
  assert.deepEqual(counts(report.catalogs), counts(catalogs), 'Installed Garrison catalogs')
}
