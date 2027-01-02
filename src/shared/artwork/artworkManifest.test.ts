import { describe, expect, it, vi } from 'vitest'
import {
  ArtworkManifestClient,
  ARTWORK_MIRROR_BASE,
  artworkHash,
  artworkReference,
  artworkReferenceKey,
  canonicalArtwork,
  validateArtworkManifest,
  validMirroredBytes,
  mirroredArtworkUrl,
  validArtworkPath,
  type ArtworkManifest,
} from './artworkManifest'

const png = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  ),
)
async function fixture(date = '2026-12-16T05:00:00Z'): Promise<ArtworkManifest> {
  const hash = await artworkHash(png)
  const payload = {
    schemaVersion: 1 as const,
    assets: {
      'avatar/char_test.png': {
        sha256: hash,
        bytes: png.length,
        path: 'operators/Test-Operator/avatars/default.png',
        source: 'https://upstream.invalid/char_test.png',
      },
    },
  }
  return {
    ...payload,
    publishedAt: date,
    manifestId: 'sha256:' + (await artworkHash(canonicalArtwork(payload))),
  }
}

describe('owned runtime artwork manifest', () => {
  it('supports exact operator names, Unicode skin names and encoded second-art paths', async () => {
    const manifest = await fixture()
    const base = 'avatar/char_test.png',
      extra = 'avatar/sp_char_test.png'
    manifest.assets[extra] = {
      ...manifest.assets[base],
      path: "operators/Kal'tsit Esperanta/avatar_触及星辰#2.png",
    }
    manifest.variants = { [base]: [extra] }
    manifest.manifestId =
      'sha256:' +
      (await artworkHash(
        canonicalArtwork({
          schemaVersion: 1,
          assets: manifest.assets,
          variants: manifest.variants,
        }),
      ))
    await expect(validateArtworkManifest(manifest)).resolves.toBe(manifest)
    const client = new ArtworkManifestClient({
      load: async () => manifest,
      fetchImpl: async () => {
        throw new Error('offline')
      },
    })
    expect(await client.variantKeys(base)).toEqual([extra])
    expect(mirroredArtworkUrl(manifest.assets[extra])).toContain('%23' + '2.png')
    for (const path of [
      'operators/../x.png',
      'operators/x\\y.png',
      'operators/x /y.png',
      'operators/x\u0000/y.png',
    ])
      expect(validArtworkPath(path)).toBe(false)
    manifest.variants[base] = ['avatar/missing.png']
    await expect(validateArtworkManifest(manifest)).rejects.toThrow(/variants/)
  })
  it('validates complete identities, constrained object paths, PNG checksums and byte sizes', async () => {
    const manifest = await fixture()
    expect(await validateArtworkManifest(manifest)).toBe(manifest)
    expect(await validMirroredBytes(png, manifest.assets['avatar/char_test.png'])).toBe(true)
    const corrupt = png.slice()
    corrupt[20] ^= 1
    expect(await validMirroredBytes(corrupt, manifest.assets['avatar/char_test.png'])).toBe(false)
    const forged = structuredClone(manifest)
    forged.assets['avatar/char_test.png'].path = 'https://unowned.invalid/test.png'
    await expect(validateArtworkManifest(forged)).rejects.toThrow(/entry/)
    await expect(
      validateArtworkManifest({
        ...manifest,
        manifestId: 'sha256:' + '0'.repeat(64),
      }),
    ).rejects.toThrow(/checksum/)
  })
  it('encodes skin identifiers and rejects traversal or foreign reference URLs', () => {
    const key = 'avatar/char_test_epoque#1.png'
    const url = artworkReference(key)
    expect(url).toContain('%23')
    expect(artworkReferenceKey(url)).toBe(key)
    expect(artworkReferenceKey('https://unowned.invalid/images/avatar/x.png')).toBe(null)
    expect(() => artworkReference('../../test.png')).toThrow()
  })
  it('recovers from offline/corrupt remote data using persisted and bundled manifests', async () => {
    const older = await fixture('2026-12-01T00:00:00Z'),
      newer = await fixture()
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({ corrupt: true }))
    const client = new ArtworkManifestClient({
      load: async () => newer,
      bundled: async () => older,
      fetchImpl,
    })
    expect(await client.resolve('avatar/char_test.png')).toEqual(
      newer.assets['avatar/char_test.png'],
    )
    expect(fetchImpl).toHaveBeenCalledOnce()
    expect(String(fetchImpl.mock.calls[0][0])).toBe(`${ARTWORK_MIRROR_BASE}/main/current.json`)
  })
  it('recovers the verified browser bundle when the site and mirror go offline', async () => {
    const original = { ...(await fixture()), mirrorRevision: 'a'.repeat(40) }
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(Error('offline'))
    const bundled = vi.fn<() => Promise<unknown>>().mockResolvedValueOnce(original)
    let stored: ArtworkManifest | undefined
    const bundledCache = {
      read: vi.fn(async () => stored),
      write: vi.fn(async (value: ArtworkManifest) => {
        stored = structuredClone(value)
      }),
    }
    const options = { bundled, bundledCache, fetchImpl }
    const first = new ArtworkManifestClient(options)
    const key = 'avatar/char_test.png'
    const entry = await first.resolve(key)
    expect(entry?.mirrorRevision).toBe(original.mirrorRevision)
    expect(bundledCache.read).not.toHaveBeenCalled()
    bundled
      .mockRejectedValueOnce(Error('offline'))
      .mockResolvedValueOnce({ ...original, assets: {} })
    for (let retry = 0; retry < 2; retry++) {
      expect(await new ArtworkManifestClient(options).resolve(key)).toEqual(entry)
    }
    expect(bundledCache.write).toHaveBeenCalledOnce()
    expect(bundledCache.read).toHaveBeenCalledTimes(2)
    stored = { ...original, assets: {} }
    expect(await new ArtworkManifestClient(options).resolve(key)).toBeNull()
  })

  it('retries empty local sources after reconnect and tolerates disabled browser storage', async () => {
    const original = await fixture()
    const bundled = vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue(original)
    const unavailable = vi.fn().mockRejectedValue(Error('storage disabled'))
    const client = new ArtworkManifestClient({
      bundled,
      bundledCache: { read: unavailable, write: unavailable },
      fetchImpl: vi.fn().mockRejectedValue(Error('offline')),
    })
    const key = 'avatar/char_test.png'
    expect(await client.resolve(key)).toBeNull()
    expect(await client.resolve(key)).toBeNull()
    expect(bundled).toHaveBeenCalledOnce()
    await client.refresh(true)
    expect(await client.resolve(key)).toEqual(original.assets[key])
    expect(bundled).toHaveBeenCalledTimes(2)
    expect(unavailable).toHaveBeenCalledTimes(2)
  })

  it('activates artwork-only additions without reinstalling metadata and retains cache identities', async () => {
    const original = await fixture('2026-12-01T00:00:00Z'),
      next = await fixture()
    next.assets['is/squad/new_squad.png'] = {
      ...next.assets['avatar/char_test.png'],
    }
    next.manifestId =
      'sha256:' + (await artworkHash(canonicalArtwork({ schemaVersion: 1, assets: next.assets })))
    let remote = original
    const save = vi.fn(async () => {})
    const revision = 'a'.repeat(40)
    const client = new ArtworkManifestClient({
      fetchImpl: async (url) =>
        String(url).endsWith('/current.json')
          ? Response.json({
              schemaVersion: 1,
              revision,
              manifestId: remote.manifestId,
            })
          : Response.json(remote),
      save,
    })
    expect(await client.resolve('is/squad/new_squad.png')).toBe(null)
    remote = next
    await client.refresh(true)
    expect(await client.resolve('is/squad/new_squad.png')).toEqual({
      ...next.assets['is/squad/new_squad.png'],
      mirrorRevision: revision,
    })
    expect(mirroredArtworkUrl((await client.resolve('is/squad/new_squad.png'))!)).toBe(
      `${ARTWORK_MIRROR_BASE}/${revision}/operators/Test-Operator/avatars/default.png`,
    )
    expect((await client.resolve('avatar/char_test.png'))?.sha256).toBe(
      original.assets['avatar/char_test.png'].sha256,
    )
    expect(save).toHaveBeenCalledTimes(2)
  })
})
