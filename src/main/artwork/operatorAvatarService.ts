import { operatorIndex } from '../../shared/operators/operatorIndex'
import {
  promotionAvatarId,
  skinAvatarFilename,
  type PromotionArt,
} from '../../shared/artwork/portraits'
import { artworkAsset } from '../../shared/artwork/artwork'
import { operatorArtworkCache } from './operatorArtwork'
import { getOperatorDataset } from '../data/operatorDataService'
export async function getOperatorAvatarAsset(avatarId: string): Promise<string | null> {
  if (!/^[a-z0-9_@#+-]+$/i.test(avatarId)) return null
  return operatorArtworkCache().image(artworkAsset('avatar', skinAvatarFilename(avatarId)))
}
export async function getOperatorPromotionAvatar(
  operatorId: string,
  promotionArt: PromotionArt,
): Promise<string | null> {
  if (!/^char_[a-z0-9_]+$/i.test(operatorId) || !['e1', 'e2'].includes(promotionArt)) return null
  const operator = operatorIndex((await getOperatorDataset()).operators).byId.get(operatorId)
  if (!operator) return null
  const avatarId = promotionAvatarId(operator, promotionArt)
  if (avatarId) return getOperatorAvatarAsset(avatarId)
  const fallback = await getOperatorAvatarAsset(
    promotionArt === 'e1' ? operatorId : operatorId + '_2',
  )
  return fallback ?? (promotionArt === 'e2' ? getOperatorAvatarAsset(operatorId) : null)
}
