import {
  ARTWORK_MIRROR_BASE,
  ArtworkManifestClient,
  validMirroredBytes,
  mirroredArtworkUrl,
} from '../../../../shared/artwork/artworkManifest'

const manifest = new ArtworkManifestClient({
  load: async () => JSON.parse(localStorage.getItem('zoot-artwork-manifest-v1') ?? 'null'),
  save: async (value) => {
    localStorage.setItem('zoot-artwork-manifest-v1', JSON.stringify(value))
  },
  bundled: async () =>
    (await fetch(`${import.meta.env.BASE_URL}operator-data/artwork-manifest.json`)).json(),
})
const requests = new Map<string, Promise<string | null>>()
export const refreshMirroredArtwork = () => manifest.refresh(true)
export const mirroredVariantKeys = (key: string) => manifest.variantKeys(key)
export async function mirroredImage(reference: string, variant = 1): Promise<string | null> {
  let key = await manifest.referenceKey(reference)
  if (!key) return null
  if (variant !== 1) key = (await manifest.variantKeys(key))[variant - 2] ?? null
  if (!key) return null
  const entry = await manifest.resolve(key)
  if (!entry) return null
  const existing = requests.get(entry.sha256)
  if (existing) return existing
  const task = (async () => {
    const url = mirroredArtworkUrl(entry)
    const cacheKey = `${ARTWORK_MIRROR_BASE}/cache/sha256/${entry.sha256}.png`
    let cache: Cache | undefined
    try {
      cache = await caches.open('zoot-artwork-v1')
    } catch {
      /* storage unavailable */
    }
    let response = await cache?.match(cacheKey)
    if (response) {
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (await validMirroredBytes(bytes, entry))
        return URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
      await cache?.delete(cacheKey)
    }
    response = await fetch(url, { signal: AbortSignal.timeout(60_000) })
    if (!response.ok) return null
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (!(await validMirroredBytes(bytes, entry))) return null
    await cache
      ?.put(cacheKey, new Response(bytes, { headers: { 'Content-Type': 'image/png' } }))
      .catch(() => undefined)
    return URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
  })().catch(() => null)
  requests.set(entry.sha256, task)
  if (!(await task)) requests.delete(entry.sha256)
  return task
}
