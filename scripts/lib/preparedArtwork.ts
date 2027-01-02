import { readFile } from 'node:fs/promises'
import { ArtworkCache } from '../../src/main/artwork/artworkCache.ts'
import { readDataPackage } from '../../src/shared/data-package/dataPackageReader.ts'
import { mirroredAsset } from '../../src/shared/artwork/artwork.ts'
import { validateArtworkManifest } from '../../src/shared/artwork/artworkManifest.ts'

export async function preparedArtwork(root: string) {
  const read = (file: string) =>
    readFile(new URL('../../resources/bundled-data/' + file, import.meta.url), 'utf8')
  const { dataset } = await readDataPackage(await read('data-package.json'))
  const manifest = await validateArtworkManifest(JSON.parse(await read('artwork-manifest.json')))
  const cache = new ArtworkCache({
    root,
    resolveAsset: async (asset) => {
      const entry = manifest.assets[asset.kind + '/' + asset.filename]
      return mirroredAsset(asset, entry && { ...entry, mirrorRevision: manifest.mirrorRevision })
    },
  })
  return { dataset, cache, variants: manifest.variants }
}
