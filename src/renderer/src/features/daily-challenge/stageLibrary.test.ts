import { afterEach, expect, it, vi } from 'vitest'
import { prepareDownloadedMonth, validateMonth } from './challengeDownloads'
import { loadStageLibrary } from './stageLibrary'
import { resolveStage, stages } from '../../../../shared/stages/stageCatalog'
import january from './months/2027-01.json'
import { operators } from '../../../../../resources/bundled-data/operators/operators.json'
import type { Operator } from '../../../../shared/operators/operator'
import pin from '../../../../shared/stages/pin.json'

const expected = { month: january.month, revision: 1 }
const roster = operators as Operator[]
const fixture = (stageId: string) => ({
  ...january,
  ...expected,
  stageRevision: pin.commit,
  standard: [{ ...january.standard[0], stageId }, ...january.standard.slice(1)],
})
afterEach(() => vi.unstubAllGlobals())

it('resolves an additional mode and reuses the bundled preview offline', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const id = 'act18d0_ex03:normal'
  expect(stages.has(id)).toBe(false)
  const data = await prepareDownloadedMonth(fixture(id), roster, expected)
  expect(data.standard[0]).toMatchObject({
    stage: 'WD-EX-3',
    mode: 'Normal',
    map: 'act18d0_ex03.webp',
  })
  expect(validateMonth(JSON.parse(JSON.stringify(data)))).toEqual(data)
  expect(fetch).not.toHaveBeenCalled()
})

it('keeps the previous Daily pin readable and excludes CN-only stages', async () => {
  const previous = {
    ...fixture('act18d0_ex03:normal'),
    stageRevision: '6b1a54e833c0f399cd7cea7a5dbd7b94b518c22d',
  }
  const data = await prepareDownloadedMonth(previous, roster, expected)
  expect(data.standard[0].stage).toBe('WD-EX-3')
  await expect(
    prepareDownloadedMonth(fixture('act55side_01:normal'), roster, expected),
  ).rejects.toThrow('Unknown stage')
})

it('rejects an unexpected pin, unknown stage and mismatched artwork before installation', async () => {
  const fetch = vi.fn(async () => new Response('wrong bytes'))
  vi.stubGlobal('fetch', fetch)
  const input = fixture('a001_01:normal')
  await expect(
    prepareDownloadedMonth({ ...input, stageRevision: 'other' }, roster, expected),
  ).rejects.toThrow()
  await expect(prepareDownloadedMonth(fixture('unknown:normal'), roster, expected)).rejects.toThrow(
    'Unknown stage',
  )
  expect(fetch).not.toHaveBeenCalled()
  await expect(prepareDownloadedMonth(input, roster, expected)).rejects.toThrow('artwork mismatch')
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(
      /^https:\/\/raw\.githubusercontent\.com\/AK-RANDOM\/zoot-artwork\/[0-9a-f]{40}\/maps\/GT-1%20/,
    ),
    expect.anything(),
  )
})

it('keeps unresolved stages out and rejects level two without level one', async () => {
  const library = await loadStageLibrary()
  expect(library.stages.size).toBeGreaterThan(1500)
  expect(library.stages.has('act25side_s02_b:normal')).toBe(false)
  expect(() => resolveStage('main_15-09:adverse', ['2a'])).toThrow('Level 2')
})
