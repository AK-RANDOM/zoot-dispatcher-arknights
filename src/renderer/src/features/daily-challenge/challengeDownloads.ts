import { operatorIndex } from '../../../../shared/operators/operatorIndex'
import { z } from 'zod'
import { stages } from '../../../../shared/stages/stageCatalog'
import pin from '../../../../shared/stages/pin.json'
import { loadStageLibrary, downloadStageImage, type StageLibrary } from './stageLibrary'
import { expandStandard, openingEntry, standardEntry } from './challengeMonths'
import type { Operator } from '../../../../shared/operators/operator'
import { isOpeningThemesForRegion } from '../../../../shared/is-starter/isStarter'
import { isOpeningPool } from '../../../../shared/is-starter/isStarterTemporaryOperators'
import { lastChallengeDate, mergeChallengeDays } from './dailyChallenges'
import { mergeOpenings } from './dailyISStarter'
import { challengeArtwork } from './challengeArtwork'
import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'

const bundledThrough = lastChallengeDate.slice(0, 7)
const source = 'https://raw.githubusercontent.com/AK-RANDOM/zoot-challenges/main/'
const id = z.string().min(1).max(256)
const file = z.string().regex(/^[\w.-]+\.(webp|png)$/)
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)
const listing = z.object({ month, revision: z.number().int().positive() })
const catalog = z.object({
  version: z.literal(1),
  months: z.array(listing).max(240),
})
// Old downloads embed the full stage. Keep expanded records readable after an offline restart.
const expandedEntry = z.object({
  day: z.number().int(),
  date: z.iso.date(),
  stage: id,
  name: id,
  mode: id,
  eventTitle: id,
  condition: z
    .string()
    .nullish()
    .transform((v) => v ?? ''),
  squad: z
    .array(z.object({ id, name: id.optional() }))
    .min(1)
    .max(12),
  map: file,
  bosses: z.array(z.object({ id, name: id, artwork: file })),
  modifiers: z.array(z.object({ id, label: id, text: z.string() })),
})
const pack = listing.extend({
  standard: z
    .array(z.union([standardEntry, expandedEntry]))
    .min(28)
    .max(31),
  is: z.array(openingEntry).min(28).max(31),
  artwork: z
    .record(
      file,
      z
        .string()
        .max(3000000)
        .regex(/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+=*$/),
    )
    .default({}),
})
type Pack = ReturnType<typeof validateMonth>
const themes = isOpeningThemesForRegion('global')
export function validateMonth(
  value: unknown,
  operators?: readonly Operator[],
  library?: StageLibrary,
) {
  const parsed = pack.parse(value)
  const data = {
    ...parsed,
    standard: parsed.standard.map((entry) => {
      if (!('stageId' in entry)) return entry
      const from = library?.archiveDates.get(entry.stageId)
      if (from && Date.parse(from) > Date.parse(entry.date + 'T11:00:00Z'))
        throw Error('Stage not yet available for ' + entry.date)
      return expandStandard(entry, library?.stages)
    }),
  }
  const [year, m] = data.month.split('-').map(Number)
  const count = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const roster = operators && operatorIndex(operators).byId
  const pool = operators && new Set(isOpeningPool(operators).map((o) => o.id))
  if (data.standard.length !== count || data.is.length !== count)
    throw Error('Incomplete challenge month.')
  for (let i = 0; i < count; i++) {
    const date = data.month + '-' + String(i + 1).padStart(2, '0')
    const day = data.standard[i],
      run = data.is[i]
    const theme = themes.find((t) => t.id === run.themeId)
    if (
      day.day !== i + 1 ||
      day.date !== date ||
      run.date !== date ||
      !theme?.squads.some((s) => s.id === run.squadId) ||
      !theme.voucherSets.some((v) => v.id === run.voucherSetId)
    )
      throw Error('Unsupported challenge for ' + date)
    if (
      (roster && day.squad.some((o) => !roster.has(o.id))) ||
      (pool && run.operators.some((o) => !pool.has(o)))
    )
      throw Error('Required operators are unavailable for ' + date)
    if (
      !(data.artwork[day.map] || dailyChallengeMapUrl(day.map) || library?.images.has(day.map)) ||
      day.bosses.some(
        (b) =>
          !(
            data.artwork[b.artwork] ||
            dailyChallengeBossUrl(b.artwork) ||
            library?.images.has(b.artwork)
          ),
      )
    )
      throw Error('Missing artwork for ' + date)
  }
  return data
}
const installed = new Map<string, Pack>()
function apply(p: Pack) {
  installed.set(p.month, p)
  for (const [file, url] of Object.entries(p.artwork)) challengeArtwork.set(file, url)
  mergeChallengeDays(p.standard)
  mergeOpenings(p.is)
}
async function storage(updates?: Pack[]) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('zoot-challenge-months', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('months', { keyPath: 'month' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise<unknown[]>((resolve, reject) => {
      const tx = db.transaction('months', updates ? 'readwrite' : 'readonly')
      const store = tx.objectStore('months')
      for (const update of updates ?? []) store.put(update)
      const all = updates ? null : store.getAll()
      tx.oncomplete = () => resolve(all?.result ?? [])
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
export async function restoreChallenges() {
  for (const item of await storage()) {
    try {
      apply(validateMonth(item))
    } catch {
      console.warn('Skipped an incompatible challenge month.')
    }
  }
}
async function read(path: string) {
  const response = await fetch(source + path, {
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw Error('Challenge download unavailable (' + response.status + ').')
  return response.json() as Promise<unknown>
}
// Cache the expanded month and verified image bytes together. Restoring it needs no network or library.
export async function prepareDownloadedMonth(
  value: unknown,
  operators: readonly Operator[],
  expected: z.infer<typeof listing>,
) {
  const revisions = [pin.commit, ...pin.compatibleDaily.map((entry) => entry.commit)]
  const input = pack.extend({ stageRevision: z.literal(revisions).optional() }).parse(value)
  if (input.month !== expected.month || input.revision !== expected.revision)
    throw Error('Challenge version mismatch. Retry later.')
  const needsLibrary = input.standard.some(
    (entry) => 'stageId' in entry && !stages.has(entry.stageId),
  )
  const library = needsLibrary ? await loadStageLibrary() : undefined
  const data = validateMonth(input, operators, library)
  if (library) {
    const required = new Set<string>()
    input.standard.forEach((entry, index) => {
      if (!('stageId' in entry) || !library.stages.has(entry.stageId)) return
      const day = data.standard[index]
      required.add(day.map)
      for (const boss of day.bosses) required.add(boss.artwork)
    })
    for (const file of required) {
      if (library.images.has(file))
        data.artwork[file] = await downloadStageImage(library, file, data.artwork[file])
    }
  }
  return validateMonth(data, operators)
}

export async function downloadChallenges(operators: readonly Operator[]) {
  const check = await window.desktop.checkOperatorUpdates()
  if (!check.online || !check.latest) throw Error(check.message)
  if (check.updateAvailable) throw Error('Update operator data first, then download challenges.')
  const index = catalog.parse(await read('index.json'))
  const updates: Pack[] = []
  for (const entry of index.months) {
    if (
      entry.month <= bundledThrough ||
      (installed.get(entry.month)?.revision ?? 0) >= entry.revision
    )
      continue
    const next = await prepareDownloadedMonth(
      await read('months/' + entry.month + '.json'),
      operators,
      entry,
    )
    updates.push(next)
  }
  if (updates.length) {
    await storage(updates)
    updates.forEach(apply)
  }
  return updates.length
}
