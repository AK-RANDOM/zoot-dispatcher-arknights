import { validArtworkPng, MAX_ARTWORK_BYTES } from './artworkDownload.ts'

export const ARTWORK_MIRROR_BASE = 'https://raw.githubusercontent.com/AK-RANDOM/zoot-artwork'
export interface MirroredArtwork {
  mirrorRevision?: string
  sha256: string
  bytes: number
  path: string
  source: string
  gitBlob?: string
}
export interface ArtworkManifest {
  mirrorRevision?: string
  schemaVersion: 1
  manifestId: string
  publishedAt: string
  assets: Record<string, MirroredArtwork>
  variants?: Record<string, string[]>
}
export function canonicalArtwork(value: unknown): string {
  const sort = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sort)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.entries(v)
              .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
              .map(([k, x]) => [k, sort(x)]),
          )
        : v
  return JSON.stringify(sort(value)) + '\n'
}
export async function artworkHash(bytes: string | Uint8Array): Promise<string> {
  const data = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : new Uint8Array(bytes)
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
}
export function validArtworkKey(key: string): boolean {
  return (
    /^[a-zA-Z0-9_@#+.() /-]+\.png$/.test(key) &&
    !key.split('/').some((p) => !p || p === '.' || p === '..')
  )
}
export function validArtworkPath(path: string): boolean {
  return (
    typeof path === 'string' &&
    path.length <= 1024 &&
    path.endsWith('.png') &&
    !/[<>:"\\|?*]/.test(path) &&
    ![...path].some((char) => char.codePointAt(0)! < 32 || char.codePointAt(0) === 127) &&
    !path.split('/').some((part) => !part || part === '.' || part === '..' || /[. ]$/.test(part))
  )
}
export function artworkReference(key: string): string {
  if (!validArtworkKey(key)) throw new Error('Invalid artwork key')
  return `${ARTWORK_MIRROR_BASE}/main/images/${key.split('/').map(encodeURIComponent).join('/')}`
}
export function artworkReferenceKey(url: string): string | null {
  if (!url.startsWith(ARTWORK_MIRROR_BASE + '/')) return null
  const match = url
    .slice(ARTWORK_MIRROR_BASE.length + 1)
    .match(/^(?:main|[a-f0-9]{40})\/images\/(.+)$/)
  if (!match) return null
  try {
    const key = decodeURIComponent(match[1])
    return validArtworkKey(key) ? key : null
  } catch {
    return null
  }
}
export function validateArtworkPointer(value: unknown): {
  schemaVersion: 1
  revision: string
  manifestId: string
} {
  const pointer = value as { schemaVersion: 1; revision: string; manifestId: string }
  if (
    !pointer ||
    pointer.schemaVersion !== 1 ||
    !/^[a-f0-9]{40}$/.test(pointer.revision) ||
    !/^sha256:[a-f0-9]{64}$/.test(pointer.manifestId)
  )
    throw new Error('Invalid artwork snapshot pointer')
  return pointer
}
export function mirroredArtworkUrl(entry: MirroredArtwork): string {
  const revision = entry.mirrorRevision ?? 'main'
  if (revision !== 'main' && !/^[a-f0-9]{40}$/.test(revision))
    throw new Error('Invalid artwork snapshot')
  return `${ARTWORK_MIRROR_BASE}/${revision}/${entry.path.split('/').map(encodeURIComponent).join('/')}`
}
export async function validateArtworkManifest(value: unknown): Promise<ArtworkManifest> {
  const manifest = value as ArtworkManifest
  if (
    !manifest ||
    manifest.schemaVersion !== 1 ||
    !/^sha256:[a-f0-9]{64}$/.test(manifest.manifestId) ||
    !Number.isFinite(Date.parse(manifest.publishedAt)) ||
    !manifest.assets ||
    typeof manifest.assets !== 'object' ||
    Array.isArray(manifest.assets) ||
    Object.keys(manifest.assets).length > 30_000
  )
    throw new Error('Invalid artwork manifest')
  if (manifest.mirrorRevision !== undefined && !/^[a-f0-9]{40}$/.test(manifest.mirrorRevision))
    throw new Error('Invalid artwork snapshot')
  for (const [key, asset] of Object.entries(manifest.assets)) {
    if (
      !validArtworkKey(key) ||
      !asset ||
      !/^[a-f0-9]{64}$/.test(asset.sha256) ||
      !Number.isSafeInteger(asset.bytes) ||
      asset.bytes <= 0 ||
      asset.bytes > MAX_ARTWORK_BYTES ||
      !validArtworkPath(asset.path) ||
      !/^(operators|skins|integrated-strategies|account-avatars|ui|other-art)\//.test(asset.path) ||
      typeof asset.source !== 'string'
    )
      throw new Error('Invalid artwork manifest entry')
  }
  if (manifest.variants !== undefined) {
    if (
      !manifest.variants ||
      typeof manifest.variants !== 'object' ||
      Array.isArray(manifest.variants)
    )
      throw new Error('Invalid artwork variants')
    for (const [base, extras] of Object.entries(manifest.variants)) {
      if (
        !manifest.assets[base] ||
        !Array.isArray(extras) ||
        extras.length > 8 ||
        extras.some((key) => typeof key !== 'string' || key === base || !manifest.assets[key]) ||
        new Set(extras).size !== extras.length
      )
        throw new Error('Invalid artwork variants')
    }
  }
  if (
    'sha256:' +
      (await artworkHash(
        canonicalArtwork({
          schemaVersion: 1,
          assets: manifest.assets,
          ...(manifest.variants ? { variants: manifest.variants } : {}),
        }),
      )) !==
    manifest.manifestId
  )
    throw new Error('Artwork manifest checksum mismatch')
  return manifest
}

export class ArtworkManifestClient {
  private manifest?: ArtworkManifest
  private pending?: Promise<void>
  private lastCheck = 0
  constructor(
    private options: {
      fetchImpl?: typeof fetch
      load?: () => Promise<unknown>
      save?: (manifest: ArtworkManifest) => Promise<void>
      bundled?: () => Promise<unknown>
      bundledCache?: {
        read: () => Promise<unknown>
        write: (manifest: ArtworkManifest) => Promise<void>
      }
    } = {},
  ) {}
  async refresh(force = false): Promise<void> {
    if (this.pending) return this.pending
    this.pending = (async () => {
      if (
        !force &&
        this.lastCheck &&
        Date.now() - this.lastCheck < (this.manifest ? 60 * 60_000 : 60_000)
      )
        return
      // An offline first request can fail before the browser has any local data.
      // Retry the local sources on the next check until a valid manifest is found.
      if (!this.manifest) {
        const { load, bundled, bundledCache } = this.options
        for (const source of [load, bundled, bundledCache?.read]) {
          if (!source) continue
          try {
            const candidate = await validateArtworkManifest(await source())
            if (
              !this.manifest ||
              Date.parse(candidate.publishedAt) > Date.parse(this.manifest.publishedAt)
            )
              this.manifest = candidate
            if (source === bundled) {
              // Save only validated data. Never replace an artwork-only update in storage.
              await bundledCache?.write(candidate).catch(() => undefined)
              break
            }
          } catch {
            /* preserve other recovery sources */
          }
        }
      }
      this.lastCheck = Date.now()
      try {
        const response = await (this.options.fetchImpl ?? fetch)(
          `${ARTWORK_MIRROR_BASE}/main/current.json`,
          { cache: 'no-cache', signal: AbortSignal.timeout(8000) },
        )
        if (!response.ok || Number(response.headers.get('content-length')) > 16 * 1024 * 1024)
          throw new Error('Artwork manifest unavailable')
        const pointer = validateArtworkPointer(await response.json())
        if (pointer.manifestId === this.manifest?.manifestId && this.manifest.mirrorRevision) return
        const manifestResponse = await (this.options.fetchImpl ?? fetch)(
          `${ARTWORK_MIRROR_BASE}/${pointer.revision}/manifest.json`,
          { signal: AbortSignal.timeout(8000) },
        )
        if (!manifestResponse.ok) throw new Error('Artwork snapshot unavailable')
        const text = await manifestResponse.text()
        if (text.length > 16 * 1024 * 1024) throw new Error('Artwork manifest too large')
        const next = await validateArtworkManifest(JSON.parse(text))
        if (next.manifestId !== pointer.manifestId)
          throw new Error('Artwork snapshot selection mismatch')
        next.mirrorRevision = pointer.revision
        if (this.manifest && Date.parse(next.publishedAt) < Date.parse(this.manifest.publishedAt))
          return
        if (next.manifestId !== this.manifest?.manifestId) {
          this.manifest = next
          await this.options.save?.(next).catch(() => undefined)
        }
      } catch {
        /* offline/corrupt sources retain the last validated manifest */
      }
    })().finally(() => {
      this.pending = undefined
    })
    return this.pending
  }
  async resolve(key: string): Promise<MirroredArtwork | null> {
    if (!validArtworkKey(key)) return null
    await this.refresh()
    const entry = this.manifest?.assets[key]
    return entry
      ? {
          ...entry,
          ...(this.manifest?.mirrorRevision
            ? { mirrorRevision: this.manifest.mirrorRevision }
            : {}),
        }
      : null
  }
  async variantIndex(): Promise<Record<string, string[]>> {
    await this.refresh()
    return structuredClone(this.manifest?.variants ?? {})
  }
  async variantKeys(key: string): Promise<string[]> {
    await this.refresh()
    return [...(this.manifest?.variants?.[key] ?? [])]
  }
  async referenceKey(url: string): Promise<string | null> {
    const key = artworkReferenceKey(url)
    if (key) return key
    // Old saved IS histories can retain upstream URLs. Match their recorded provenance without fetching upstream.
    await this.refresh()
    const withoutRevision = (value: string) =>
      value.replace(
        /^(https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+)\/(?:[a-f0-9]{40}|main)\//,
        '$1/',
      )
    return (
      Object.entries(this.manifest?.assets ?? {}).find(
        ([, asset]) => withoutRevision(asset.source) === withoutRevision(url),
      )?.[0] ?? null
    )
  }
}

export async function validMirroredBytes(
  bytes: Uint8Array,
  entry: MirroredArtwork,
): Promise<boolean> {
  return (
    bytes.length === entry.bytes &&
    validArtworkPng(bytes) &&
    (await artworkHash(bytes)) === entry.sha256
  )
}
