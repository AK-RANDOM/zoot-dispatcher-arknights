// Immutable map reference snapshot in the owned artwork repository.
export const DAILY_MAP_REVISION = 'bffcece0643b903fc3ee5a043240a68d6c9b9186'
const mapAssets = import.meta.glob('./assets/maps/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function dailyChallengeMapUrl(filename: string): string {
  return mapAssets[`./assets/maps/${filename}`]
}
