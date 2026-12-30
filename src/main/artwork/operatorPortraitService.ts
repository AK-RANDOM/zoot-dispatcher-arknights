import { operatorIndex } from '../../shared/operators/operatorIndex'
import type { PromotionArt } from '../../shared/artwork/portraits'
import { portraitResolutionOrder } from '../../shared/artwork/portraits'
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
      artworkAsset('portrait', `${operatorId}_${phase}.png`),
    )
    if (image) return image
  }
  for (const phase of portraitResolutionOrder(operatorId, promotionArt)) {
    const image = await operatorArtworkCache().image(
      artworkAsset('portrait', operatorId + '_' + phase + '.png'),
    )
    if (image) return image
  }
  return null
}
export async function getOperatorSkinPortrait(
  operatorId: string,
  skinId: string,
  artVariant: 1 | 2 = 1,
): Promise<string | null> {
  if (!/^char_[a-z0-9_]+$/i.test(operatorId)) return null
  const skin = operatorIndex((await getOperatorDataset()).operators)
    .byId.get(operatorId)
    ?.skins?.find((skin) => skin.id === skinId)
  if (!skin) return null
  const key =
    artVariant === 1
      ? `portrait/${skin.portraitId}.png`
      : (await artworkManifestClient().variantKeys(`portrait/${skin.portraitId}.png`))[
          artVariant - 2
        ]
  return key
    ? operatorArtworkCache().image(artworkAsset('portrait', key.slice('portrait/'.length)))
    : null
}
export async function getOperatorSkinAvatar(
  operatorId: string,
  skinId: string,
  artVariant: 1 | 2 = 1,
): Promise<string | null> {
  if (!/^char_[a-z0-9_]+$/i.test(operatorId)) return null
  const skin = operatorIndex((await getOperatorDataset()).operators)
    .byId.get(operatorId)
    ?.skins?.find((skin) => skin.id === skinId)
  if (!skin?.avatarId) return null
  const key =
    artVariant === 1
      ? `avatar/${skin.avatarId}.png`
      : (await artworkManifestClient().variantKeys(`avatar/${skin.avatarId}.png`))[artVariant - 2]
  return key
    ? operatorArtworkCache().image(artworkAsset('avatar', key.slice('avatar/'.length)))
    : null
}
