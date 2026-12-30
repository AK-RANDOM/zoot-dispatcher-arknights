import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  cachedImage: vi.fn<() => Promise<string | null>>(),
  image: vi.fn<(asset: unknown) => Promise<string>>(async () => 'cached-image'),
  variants: vi.fn(async () => ['portrait/source_declared_extra.png']),
}))
vi.mock('../data/operatorDataService', () => ({
  getOperatorDataset: async () => ({
    operators: [
      {
        id: 'char_test',
        skins: [
          {
            id: 'char_test@skin#1',
            portraitId: 'char_test_skin#1',
            avatarId: 'char_test_skin#1',
          },
        ],
      },
    ],
  }),
}))
vi.mock('./operatorArtwork', () => ({
  operatorArtworkCache: () => ({ image: mocks.image, cachedImage: mocks.cachedImage }),
  artworkManifestClient: () => ({ variantKeys: mocks.variants }),
}))
import {
  getOperatorPortrait,
  getOperatorSkinPortrait,
  getOperatorSkinAvatar,
} from './operatorPortraitService'
import { requireArtworkVariant } from '../../shared/platform/desktopIpc'

beforeEach(() => vi.clearAllMocks())
it('uses the manifest-declared second portrait instead of guessing an upstream filename', async () => {
  expect(await getOperatorSkinPortrait('char_test', 'char_test@skin#1', 2)).toBe('cached-image')
  expect(mocks.variants).toHaveBeenCalledWith('portrait/char_test_skin#1.png')
  expect(mocks.image.mock.calls[0][0]).toMatchObject({
    filename: 'source_declared_extra.png',
  })
})
it('keeps base skin requests unchanged and rejects undeclared appearances', async () => {
  await getOperatorSkinAvatar('char_test', 'char_test@skin#1')
  expect(mocks.image.mock.calls[0][0]).toMatchObject({
    filename: 'char_test_skin#1.png',
  })
  expect(mocks.variants).not.toHaveBeenCalled()
  expect(await getOperatorSkinPortrait('char_test', 'char_test@unknown#1', 2)).toBe(null)
  expect(requireArtworkVariant(undefined)).toBe(1)
  expect(requireArtworkVariant(2)).toBe(2)
  expect(() => requireArtworkVariant(3)).toThrow()
})

it('checks the cached E1 fallback before any network attempt for E2', async () => {
  mocks.cachedImage.mockResolvedValueOnce(null).mockResolvedValueOnce('local fallback')
  expect(await getOperatorPortrait('char_test', 'e2')).toBe('local fallback')
  expect(mocks.cachedImage).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ filename: 'char_test_2.png' }),
  )
  expect(mocks.cachedImage).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ filename: 'char_test_1.png' }),
  )
  expect(mocks.image).not.toHaveBeenCalled()
})
it('does not use a portrait variant for a square avatar', async () => {
  expect(await getOperatorSkinAvatar('char_test', 'char_test@skin#1', 2)).toBeNull()
  expect(mocks.image).not.toHaveBeenCalled()
})
