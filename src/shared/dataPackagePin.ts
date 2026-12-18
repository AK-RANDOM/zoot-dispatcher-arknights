/** Reviewed build selection. Builds never resolve a channel or live game tables. */
export const DATA_PACKAGE_PIN = {
  packageId: 'sha256:b43c1838c06f9897c673cb4be863a1dd72476119185e4f40af2e06bd5535e597',
  artifactSha256: '69503a74d7c166553d6fbdb9d9b2cee7fe6f891c73e7d2ef91b9e0c479ba15f2',
  artifactBytes: 2057294,
  snapshotSha256: 'b7fea59050c805d01e75fc36cd2dec0e55416378e6132ba533ad7fabf723ca16',
  baseUrl:
    'https://raw.githubusercontent.com/AK-RANDOM/zoot-dispatcher-arknights/refs/heads/codex/data-packages/',
  updateChannel: 'production' as const,
}
