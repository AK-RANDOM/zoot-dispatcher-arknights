import { challengeArtwork } from './challengeArtwork'
// Boss artwork snapshot in AK-RANDOM/zoot-artwork.
export const DAILY_BOSS_ARTWORK_REVISION = '8a9bc2b4e6085e77b461bf7cf719092f6d4226f5'

const artwork = import.meta.glob('../../assets/bosses/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function dailyChallengeBossUrl(filename: string): string {
  return challengeArtwork.get(filename) ?? artwork[`../../assets/bosses/${filename}`]
}
