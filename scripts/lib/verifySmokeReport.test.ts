import { expect, it } from 'vitest'
import { verifySmokeReport } from './verifySmokeReport'
import type { DataBuildInfo } from './dataPackageBundling'

const expected: DataBuildInfo = {
  schemaVersion: 1,
  applicationCommit: 'a'.repeat(40),
  sourceDirty: false,
  packageId: 'sha256:' + '1'.repeat(64),
  artifactSha256: '2'.repeat(64),
  channel: 'preview',
  artworkId: 'sha256:' + '3'.repeat(64),
}
const catalogs = [
  { region: 'cn', locale: 'en', events: 42 },
  { region: 'global', locale: 'en', events: 41 },
]
const report = {
  packaged: true,
  version: '1.0.0',
  build: expected,
  artworkId: expected.artworkId,
  info: { origin: 'bundled', operatorCount: 10, packageId: expected.packageId },
  operators: 10,
  catalogs,
}
const verify = (overrides: Partial<typeof report>) =>
  verifySmokeReport({ ...report, ...overrides }, expected, '1.0.0', 10, catalogs)

it('accepts the exact package with catalogues in any order', () => {
  expect(() => verify({ catalogs: [...catalogs].reverse() })).not.toThrow()
})
it('rejects stale, dirty or wrong-channel builds even if the roster size agrees', () => {
  for (const change of [
    { sourceDirty: true },
    { channel: 'production' as const },
    { applicationCommit: 'b'.repeat(40) },
    { artifactSha256: '4'.repeat(64) },
  ]) {
    expect(() => verify({ build: { ...expected, ...change } })).toThrow(/Windows build marker/)
  }
})
it('rejects a reused profile, incorrect artwork, substituted catalogues and invalid counts', () => {
  for (const change of [
    { info: { ...report.info, origin: 'cache' } },
    { artworkId: 'unexpected' },
    { operators: 0 },
    { catalogs: [catalogs[0], catalogs[0]] },
    { catalogs: [catalogs[0], { ...catalogs[1], events: 40 }] },
  ]) {
    expect(() => verify(change)).toThrow()
  }
})
