import { expect, it, vi } from 'vitest'
import { getBundledClassIcon } from './operatorUiAssetService'

const read = vi.hoisted(() => vi.fn(async () => Buffer.from('icon')))
vi.mock('node:fs/promises', () => ({ readFile: read }))
vi.mock('electron', () => ({ app: { isPackaged: false, getAppPath: () => '/test' } }))
vi.mock('../data/operatorDataService', () => ({ getOperatorDataset: vi.fn() }))

it('shares pending icon reads and retries a failed read', async () => {
  read.mockRejectedValueOnce(Error('unavailable'))
  expect(await Promise.all([getBundledClassIcon('Guard'), getBundledClassIcon('Guard')])).toEqual([
    null,
    null,
  ])
  const results = await Promise.all(Array.from({ length: 32 }, () => getBundledClassIcon('Guard')))
  expect(new Set(results)).toEqual(new Set(['data:image/png;base64,aWNvbg==']))
  expect(await getBundledClassIcon('Guard')).toBe(results[0])
  expect(read).toHaveBeenCalledTimes(2)
})
