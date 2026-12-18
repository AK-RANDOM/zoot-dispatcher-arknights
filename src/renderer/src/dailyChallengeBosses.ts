// Boss artwork snapshot in AK-RANDOM/zoot-artwork.
export const DAILY_BOSS_ARTWORK_REVISION = '6384567aeaf6a40716a8f377940b5aeebb174f5b'

const artwork = import.meta.glob('./assets/bosses/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function dailyChallengeBossUrl(filename: string): string {
  return artwork[`./assets/bosses/${filename}`]
}
