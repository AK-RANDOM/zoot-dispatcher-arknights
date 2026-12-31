import { artworkUrls } from './artworkUrls'
import { artworkVariantKey } from '../../../../shared/artwork/portraits'
import {
  ARTWORK_MIRROR_BASE,
  ArtworkManifestClient,
  validMirroredBytes,
  mirroredArtworkUrl,
} from '../../../../shared/artwork/artworkManifest'

const bundledUrl = `${import.meta.env.BASE_URL}operator-data/artwork-manifest.json`
const artworkCache = () => caches.open('zoot-artwork-v1')
const manifest = new ArtworkManifestClient({
  load: async () => JSON.parse(localStorage.getItem('zoot-artwork-manifest-v1') ?? 'null'),
  save: async (value) => {
    localStorage.setItem('zoot-artwork-manifest-v1', JSON.stringify(value))
  },
  bundled: async () => {
    const response = await fetch(bundledUrl, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error('Bundled artwork manifest unavailable')
    return response.json()
  },
  bundledCache: {
    read: async () => (await (await artworkCache()).match(bundledUrl))?.json(),
    write: async (value) => (await artworkCache()).put(bundledUrl, Response.json(value)),
  },
})
export const refreshMirroredArtwork = () => manifest.refresh(true)
export const mirroredVariants = () => manifest.variantIndex()
const mirroredVariantKeys = (key: string) => manifest.variantKeys(key)
export async function mirroredImage(reference: string, variant = 1): Promise<string | null> {
  let key = await manifest.referenceKey(reference)
  if (!key) return null
  key = await artworkVariantKey(key, variant, mirroredVariantKeys)
  if (!key) return null
  const entry = await manifest.resolve(key)
  if (!entry) return null
  return artworkUrls.load(entry.sha256, async () => {
    const url = mirroredArtworkUrl(entry)
    const cacheKey = `${ARTWORK_MIRROR_BASE}/cache/sha256/${entry.sha256}.png`
    let cache: Cache | undefined
    try {
      cache = await artworkCache()
    } catch {
      /* storage unavailable */
    }
    let response = await cache?.match(cacheKey).catch(() => undefined)
    if (response) {
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (await validMirroredBytes(bytes, entry)) return new Blob([bytes], { type: 'image/png' })
      await cache?.delete(cacheKey).catch(() => undefined)
    }
    response = await fetch(url, { signal: AbortSignal.timeout(60_000) })
    if (!response.ok) return null
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (!(await validMirroredBytes(bytes, entry))) return null
    await cache
      ?.put(cacheKey, new Response(bytes, { headers: { 'Content-Type': 'image/png' } }))
      .catch(() => undefined)
    return new Blob([bytes], { type: 'image/png' })
  })
}
