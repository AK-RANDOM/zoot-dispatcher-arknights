import { artworkReference } from '../../shared/artwork/artworkManifest'
import { operatorArtworkCache } from '../artwork/operatorArtwork'

export async function getArknightsProfileAvatar(avatarId: string): Promise<string | null> {
  try {
    if (!/^[a-zA-Z0-9_@#+-]+$/.test(avatarId)) return null
    const image = await operatorArtworkCache().image({
      kind: 'avatar',
      filename: `${avatarId}.png`,
      key: `profile/${avatarId}.png`,
      url: artworkReference(`profile/${avatarId}.png`),
      legacy: [],
    })
    if (!image) return null
    return image
  } catch {
    return null
  }
}
