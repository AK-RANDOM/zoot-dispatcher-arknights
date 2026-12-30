import type { DesktopApi } from '../../../../shared/platform/desktop'
import { operatorIndex } from '../../../../shared/operators/operatorIndex'
import {
  CLASS_ICON_FILES,
  factionIconFile,
  subclassIconFile,
} from '../../../../shared/operators/operatorAssets'
import { operatorAvatarSourceFilename } from '../../../../shared/artwork/operatorAvatar'
import { artworkSourceUrl } from '../../../../shared/artwork/artworkSources'
import { artworkReference } from '../../../../shared/artwork/artworkManifest'
import {
  mirroredImage,
  refreshMirroredArtwork,
  mirroredVariants,
} from '../../components/artwork/mirroredArtwork'
import {
  promotionAvatarId,
  portraitFilename,
  portraitResolutionOrder,
  skinAvatarFilename,
  skinArtworkKey,
} from '../../../../shared/artwork/portraits'
import { bundledIconUrl } from '../../components/artwork/bundledIcons'
import { createBrowserDataPackage } from './browserDataPackage'
import {
  clearBrowserAccount,
  getBrowserAccount,
  requestBrowserLoginCode,
  syncBrowserAccount,
} from './browserAccount'

const dataRoot = `${import.meta.env.BASE_URL}operator-data/`
const dataPackage = createBrowserDataPackage(dataRoot)
const getOperatorDataset = () => dataPackage.getDataset()

async function findOperator(operatorId: string) {
  return operatorIndex((await getOperatorDataset()).operators).byId.get(operatorId)
}

const avatar = (avatarId: string) =>
  mirroredImage(artworkSourceUrl('avatar', skinAvatarFilename(avatarId)))
const noOp = () => undefined
const unavailable = async (): Promise<never> => {
  throw new Error('This action is available in the Windows app.')
}

export const browserApi: DesktopApi = {
  platform: 'browser',
  getOperatorDataset,
  getOperatorDataInfo: () => dataPackage.getInfo(),
  getGarrisonEvents: (region, locale) => dataPackage.getCatalog(region, locale),
  getOperatorImage: (id) =>
    mirroredImage(artworkSourceUrl('avatar', operatorAvatarSourceFilename(id))),
  getOperatorAvatarAsset: avatar,
  async getOperatorPromotionAvatar(id, promotion) {
    const preferred = promotionAvatarId(await findOperator(id), promotion)
    const preferredUrl = await avatar(preferred ?? (promotion === 'e2' ? `${id}_2` : id))
    return preferredUrl ?? browserApi.getOperatorImage(id)
  },
  async getOperatorPortrait(id, promotion) {
    for (const phase of portraitResolutionOrder(id, promotion)) {
      const url = await mirroredImage(artworkSourceUrl('portrait', portraitFilename(id, phase)))
      if (url) return url
    }
    return null
  },
  getArtworkVariants: mirroredVariants,
  async getOperatorSkinPortrait(id, skinId, artVariant = 1) {
    const key = skinArtworkKey(await findOperator(id), skinId, 'portrait')
    return key ? mirroredImage(artworkReference(key), artVariant) : null
  },
  async getOperatorSkinAvatar(id, skinId, artVariant = 1) {
    const key = skinArtworkKey(await findOperator(id), skinId, 'avatar')
    return key ? mirroredImage(artworkReference(key), artVariant) : null
  },
  getClassIcon: async (operatorClass) =>
    bundledIconUrl('class-icons', CLASS_ICON_FILES[operatorClass]),
  getSubclassIcon: async (id) => bundledIconUrl('subclass-icons', subclassIconFile(id)),
  async getFactionIcon(id) {
    const { factionLabels } = await getOperatorDataset()
    return bundledIconUrl('faction-icons', factionIconFile(factionLabels[id]))
  },
  getImportedArknightsAccount: getBrowserAccount,
  getArknightsProfileAvatar: (id) => mirroredImage(artworkReference(`profile/${id}.png`)),
  setGarrisonCloseDirty: noOp,
  onGarrisonCloseDecisionRequested: () => noOp,
  completeGarrisonCloseDecision: noOp,
  onGarrisonCloseSaveFailed: () => noOp,
  completeGarrisonCloseSave: noOp,
  onGarrisonCloseSaveRequested: () => noOp,
  onPortraitSyncProgress: () => noOp,
  checkOperatorUpdates: () => dataPackage.checkUpdates(),
  updateOperatorData: async () => {
    const result = await dataPackage.installUpdate()
    await refreshMirroredArtwork()
    return result
  },
  getArtworkStorageInfo: unavailable,
  openArtworkStorageFolder: unavailable,
  clearDownloadedArtwork: unavailable,
  startCompleteArtworkDownload: unavailable,
  getPortraitSyncProgress: unavailable,
  startPortraitSync: unavailable,
  cancelPortraitSync: unavailable,
  requestArknightsLoginCode: requestBrowserLoginCode,
  syncArknightsAccount: syncBrowserAccount,
  clearImportedArknightsAccount: clearBrowserAccount,
}
