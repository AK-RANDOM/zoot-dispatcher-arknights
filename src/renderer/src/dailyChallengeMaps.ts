// Immutable map reference snapshot in the owned artwork repository.
export const DAILY_MAP_REVISION = '8a9bc2b4e6085e77b461bf7cf719092f6d4226f5'
const mapAssets = import.meta.glob('./assets/maps/*.{webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function dailyChallengeMapUrl(filename: string): string {
  return mapAssets[`./assets/maps/${filename}`]
}
