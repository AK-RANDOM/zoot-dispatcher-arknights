import { operatorIndex } from '../../shared/operators/operatorIndex'
import type { PromotionArt } from '../../shared/artwork/portraits'
import {
  portraitResolutionOrder,
  portraitFilename,
  skinArtworkKey,
  artworkVariantKey,
} from '../../shared/artwork/portraits'
import { artworkAsset } from '../../shared/artwork/artwork'
import { getOperatorDataset } from '../data/operatorDataService'
import { operatorArtworkCache, artworkManifestClient } from './operatorArtwork'
export async function getOperatorPortrait(
  operatorId: string,
  promotionArt: PromotionArt,
): Promise<string | null> {
  if (!/^char_[a-z0-9_]+$/i.test(operatorId) || !['e1', 'e2'].includes(promotionArt)) return null
  if (!operatorIndex((await getOperatorDataset()).operators).byId.has(operatorId)) return null
  for (const phase of portraitResolutionOrder(operatorId, promotionArt)) {
    const image = await operatorArtworkCache().cachedImage(
      artworkAsset('portrait', portraitFilename(operatorId, phase)),
    )
    if (image) return image
  }
  for (const phase of portraitResolutionOrder(operatorId, promotionArt)) {
    const image = await operatorArtworkCache().image(
      artworkAsset('portrait', portraitFilename(operatorId, phase)),
    )
    if (image) return image
  }
  return null
}
async function skinImage(
  kind: 'avatar' | 'portrait',
  operatorId: string,
  skinId: string,
  variant: 1 | 2,
) {
  if (!/^char_[a-z0-9_]+$/i.test(operatorId)) return null
  const operator = operatorIndex((await getOperatorDataset()).operators).byId.get(operatorId)
  const base = skinArtworkKey(operator, skinId, kind)
  if (!base) return null
  const key = await artworkVariantKey(base, variant, (key) =>
    artworkManifestClient().variantKeys(key),
  )
  return key ? operatorArtworkCache().image(artworkAsset(kind, key.slice(kind.length + 1))) : null
}

export function getOperatorSkinPortrait(operatorId: string, skinId: string, artVariant: 1 | 2 = 1) {
  return skinImage('portrait', operatorId, skinId, artVariant)
}

export function getOperatorSkinAvatar(operatorId: string, skinId: string, artVariant: 1 | 2 = 1) {
  return skinImage('avatar', operatorId, skinId, artVariant)
}
