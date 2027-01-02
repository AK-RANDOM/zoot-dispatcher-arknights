import { describe, expect, it } from 'vitest'
import { artworkAction } from './ArtworkDownloadStatus'

describe('offline artwork controls', () => {
  it.each([
    ['idle', 0, 0, 'Download All'],
    ['downloading', 2, 1, 'Pause'],
    ['cancelled', 2, 1, 'Resume'],
    ['failed', 0, 0, 'Retry'],
    ['complete', 1, 0, 'Retry'],
    ['complete', 0, 1, 'Retry'],
    ['complete', 0, 0, 'Check Artwork'],
  ] as const)(
    'shows one action for %s with %i failed and %i unavailable',
    (status, failed, unavailable, label) => {
      expect(
        artworkAction({
          status,
          failed,
          unavailable,
          completed: 60,
          total: 100,
          message: '',
        }),
      ).toBe(label)
    },
  )
})
