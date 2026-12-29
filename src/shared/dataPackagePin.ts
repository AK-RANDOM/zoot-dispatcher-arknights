/** Reviewed build selection. Builds never resolve a channel or live game tables. */
export const DATA_PACKAGE_PIN = {
  packageId: 'sha256:7d4afc897255981c2060ccfd763caa93aa57e1aea7218ab28c3bb4bf4a52e164',
  artifactSha256: '72e1ceeb7924554ea8f31d750a7a6603e8387afd3cd157807d2f504e23cac565',
  artifactBytes: 2061669,
  snapshotSha256: '687100a5eb3132a09bf57d97562fc7013b82e57b550a52b7d2b3eb6f8d138e32',
  baseUrl:
    'https://raw.githubusercontent.com/AK-RANDOM/zoot-dispatcher-arknights/refs/heads/codex/data-packages/',
  updateChannel: 'production' as const,
}
