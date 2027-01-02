import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ArtworkUrls, artworkUrls, watchArtwork } from './artworkUrls'

const read = async () => new Blob(['abc'])
beforeEach(() => {
  vi.useFakeTimers()
  let serial = 0
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => 'blob:test-' + ++serial)
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('deduplicates concurrent reads by content hash and retries misses and errors', async () => {
  const cache = new ArtworkUrls()
  const reader = vi
    .fn<() => Promise<Blob | null>>(read)
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce(null)
  expect(await Promise.all([cache.load('a', reader), cache.load('a', reader)])).toEqual([
    null,
    null,
  ])
  expect(await cache.load('a', reader)).toBeNull()
  expect(
    new Set(await Promise.all(Array.from({ length: 12 }, () => cache.load('a', reader)))),
  ).toEqual(new Set(['blob:test-1']))
  expect(reader).toHaveBeenCalledTimes(3)
})

it('pins shared images through the last release even if they exceed the idle byte limit', async () => {
  const cache = new ArtworkUrls(32, 2)
  const url = await cache.load('large', read)
  const release = cache.retain(url)
  const second = cache.retain(url)
  release()
  release()
  vi.runAllTimers()
  expect(URL.revokeObjectURL).not.toHaveBeenCalled()
  second()
  vi.runAllTimers()
  expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(url)
  expect(await cache.load('large', read)).not.toBe(url)
})

it('evicts the least recently used idle image and allows simultaneous waiters to claim hits', async () => {
  const cache = new ArtworkUrls(2)
  const a = await cache.load('a', read)
  const b = await cache.load('b', read)
  await cache.load('c', read)
  expect(await cache.load('a', read)).toBe(a)
  vi.runAllTimers()
  expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(b)
  const release = cache.retain(a)
  for (let i = 0; i < 100; i++) await cache.load(String(i), read)
  vi.runAllTimers()
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(100)
  expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(a)
  release()
})

it('ignores stale results and releases the remaining effect exactly once', async () => {
  const stale = vi.fn()
  const show = vi.fn()
  const release = vi.fn()
  const retain = vi.spyOn(artworkUrls, 'retain').mockReturnValue(release)
  const request = Promise.resolve('blob:test')
  watchArtwork(request, stale)()
  const stop = watchArtwork(request, show)
  await vi.runAllTimersAsync()
  expect(stale).not.toHaveBeenCalled()
  expect(show).toHaveBeenCalledExactlyOnceWith('blob:test')
  expect(retain).toHaveBeenCalledTimes(1)
  stop()
  expect(release).toHaveBeenCalledTimes(1)
})
