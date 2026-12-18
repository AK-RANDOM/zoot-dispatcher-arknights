// Boss artwork snapshot in AK-RANDOM/zoot-artwork.
export const DAILY_BOSS_ARTWORK_REVISION = '2a8cb3eda360718758093c7f723f4ec73d8ecd0c'

const artwork = import.meta.glob('./assets/bosses/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function dailyChallengeBossUrl(filename: string): string {
  return artwork[`./assets/bosses/${filename}`]
}
