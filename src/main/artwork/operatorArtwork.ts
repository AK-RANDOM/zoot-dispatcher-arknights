import { app } from 'electron'
import { join } from 'node:path'
import { ArtworkCache } from './artworkCache'
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises'
import {
  ArtworkManifestClient,
  mirroredArtworkUrl,
  artworkReferenceKey,
} from '../../shared/artwork/artworkManifest'

let manifest: ArtworkManifestClient | undefined
export function artworkManifestClient(): ArtworkManifestClient {
  const root = app.getPath('userData')
  const bundledRoot = app.isPackaged
    ? join(process.resourcesPath, 'bundled-data')
    : join(app.getAppPath(), 'resources/bundled-data')
  return (manifest ??= new ArtworkManifestClient({
    load: async () => JSON.parse(await readFile(join(root, 'artwork-manifest.json'), 'utf8')),
    bundled: async () =>
      JSON.parse(await readFile(join(bundledRoot, 'artwork-manifest.json'), 'utf8')),
    save: async (value) => {
      await mkdir(root, { recursive: true })
      const temporary = join(root, 'artwork-manifest.json.tmp')
      await writeFile(temporary, JSON.stringify(value))
      await rename(temporary, join(root, 'artwork-manifest.json'))
    },
  }))
}

let cache: ArtworkCache | undefined
export function operatorArtworkCache(): ArtworkCache {
  return (cache ??= new ArtworkCache({
    root: join(app.getPath('userData'), 'operator-data'),
    resolveAsset: async (asset) => {
      const key = artworkReferenceKey(asset.url)
      if (!key) return null
      const entry = await artworkManifestClient().resolve(key)
      return entry
        ? {
            ...asset,
            key: `sha256:${entry.sha256}`,
            url: mirroredArtworkUrl(entry),
            expectedSha256: entry.sha256,
            expectedBytes: entry.bytes,
          }
        : null
    },
    bundledRoot: app.isPackaged
      ? join(process.resourcesPath, 'bundled-data/operators')
      : join(app.getAppPath(), 'resources/bundled-data/operators'),
  }))
}
