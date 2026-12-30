import type { OperatorDataset } from '../operators/operator.ts'
import { operatorAvatarSourceFilename } from './operatorAvatar.ts'

/** Required images, excluding speculative legacy promotion fallbacks. */
export function requiredOperatorArtwork(dataset: OperatorDataset): string[] {
  const keys = new Set<string>()
  for (const operator of dataset.operators) {
    keys.add(`avatar/${operatorAvatarSourceFilename(operator.id)}`)
    for (const art of operator.defaultArts ?? []) {
      keys.add(`avatar/${art.avatarId}.png`)
      keys.add(`portrait/${art.portraitId}.png`)
    }
    for (const skin of operator.skins ?? []) {
      keys.add(`portrait/${skin.portraitId}.png`)
      if (skin.avatarId) keys.add(`avatar/${skin.avatarId}.png`)
    }
  }
  return [...keys].sort()
}
