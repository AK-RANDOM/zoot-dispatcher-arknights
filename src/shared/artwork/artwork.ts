import { mirroredArtworkUrl, type MirroredArtwork } from './artworkManifest.ts'
import { portraitFilename, skinPortraitFilename, skinAvatarFilename } from './portraits.ts'
import type { OperatorDataset } from '../operators/operator.ts'
import { operatorAvatarSourceFilename, legacyOperatorAvatarIds } from './operatorAvatar.ts'
import { ARTWORK_SOURCE, artworkSourceUrl } from '../artworkSources.ts'

export const ARTWORK_POLICY_VERSION = 1 as const
export const LEGACY_ARTWORK_CATEGORIES = [
  'images',
  'portraits',
  'appearance-avatars',
  'skin-portraits',
  'skin-avatars',
] as const
export interface ArtworkAsset {
  expectedSha256?: string
  expectedBytes?: number
  key: string
  kind: 'avatar' | 'portrait'
  filename: string
  url: string
  /** Read-only compatibility locations; new downloads use the shared source-keyed cache. */
  legacy: string[]
}
export function artworkAsset(
  kind: 'avatar' | 'portrait',
  filename: string,
  aliases: string[] = [],
): ArtworkAsset {
  if (!/^[a-z0-9_@#+-]+\.png$/i.test(filename)) throw new Error('Invalid artwork filename.')
  const categories =
    kind === 'avatar' ? ['appearance-avatars', 'skin-avatars'] : ['portraits', 'skin-portraits']
  if (
    aliases.some(
      (alias) =>
        !/^(images|portraits|appearance-avatars|skin-portraits|skin-avatars)\/[a-z0-9_@#+-]+\.png$/i.test(
          alias,
        ),
    )
  )
    throw new Error('Invalid legacy artwork path.')
  return {
    kind,
    filename,
    key: `${ARTWORK_SOURCE.repository}@${ARTWORK_SOURCE.revision}/${kind}/${filename}`,
    url: artworkSourceUrl(kind, filename),
    legacy: [
      ...new Set([
        ...aliases,
        ...(kind === 'avatar'
          ? legacyOperatorAvatarIds(filename).map((id) => `images/${id}.png`)
          : []),
        ...categories.map((category) => `${category}/${filename}`),
      ]),
    ].sort(),
  }
}
export function operatorAvatarAsset(operatorId: string): ArtworkAsset {
  return artworkAsset('avatar', operatorAvatarSourceFilename(operatorId), [
    `images/${operatorId}.png`,
  ])
}
export function enumerateArtwork(
  dataset: Pick<OperatorDataset, 'operators'>,
  variants: Readonly<Record<string, readonly string[]>> = {},
): ArtworkAsset[] {
  const assets = new Map<string, ArtworkAsset>()
  const add = (asset: ArtworkAsset) => {
    const previous = assets.get(asset.key)
    if (previous) previous.legacy = [...new Set([...previous.legacy, ...asset.legacy])].sort()
    else assets.set(asset.key, asset)
  }
  for (const operator of dataset.operators) {
    add(operatorAvatarAsset(operator.id))
    for (const phase of [1, 2] as const)
      add(artworkAsset('portrait', portraitFilename(operator.id, phase)))
    for (const art of operator.defaultArts ?? [])
      add(artworkAsset('avatar', skinAvatarFilename(art.avatarId)))
    for (const skin of operator.skins ?? []) {
      add(artworkAsset('portrait', skinPortraitFilename(skin.portraitId)))
      if (skin.avatarId) add(artworkAsset('avatar', skinAvatarFilename(skin.avatarId)))
    }
  }
  for (const { kind, filename } of [...assets.values()]) {
    const prefix = kind + '/'
    for (const key of variants[prefix + filename] ?? []) {
      if (key.startsWith(prefix)) add(artworkAsset(kind, key.slice(prefix.length)))
    }
  }
  return [...assets.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

export function mirroredAsset(
  asset: ArtworkAsset,
  entry?: MirroredArtwork | null,
): ArtworkAsset | null {
  return entry
    ? {
        ...asset,
        key: 'sha256:' + entry.sha256,
        url: mirroredArtworkUrl(entry),
        expectedSha256: entry.sha256,
        expectedBytes: entry.bytes,
      }
    : null
}
