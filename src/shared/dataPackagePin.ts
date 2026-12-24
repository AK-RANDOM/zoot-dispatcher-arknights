/** Reviewed build selection. Builds never resolve a channel or live game tables. */
export const DATA_PACKAGE_PIN = {
  packageId: 'sha256:c4d4a28d5d3a2ae8a17e579cb9ab11d154aad36da7fb4a184ce70e5f173512b4',
  artifactSha256: '569d405d74e8e0b4199cb3226099cb3ef8d41c649fa154e3d78e5295aaa7d6c8',
  artifactBytes: 2061669,
  snapshotSha256: 'ddb1d8676ba8a3e04d39aba821b445c2accd80ea7e60e5e24ca8973d22e5357d',
  baseUrl:
    'https://raw.githubusercontent.com/AK-RANDOM/zoot-dispatcher-arknights/refs/heads/codex/data-packages/',
  updateChannel: 'production' as const,
}
