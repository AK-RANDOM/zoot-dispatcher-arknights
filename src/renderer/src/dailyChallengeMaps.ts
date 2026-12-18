// Immutable map reference snapshot in the owned artwork repository.
export const DAILY_MAP_REVISION = '6384567aeaf6a40716a8f377940b5aeebb174f5b'
const mapAssets = import.meta.glob('./assets/maps/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function dailyChallengeMapUrl(filename: string): string {
  return mapAssets[`./assets/maps/${filename}`]
}
