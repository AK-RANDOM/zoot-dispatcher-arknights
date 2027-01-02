import { z } from 'zod'
import { standardEntry, openingEntry } from '../../../../shared/public/dailyChallenge'
export { standardEntry, openingEntry } from '../../../../shared/public/dailyChallenge'
import { resolveStage, type StageDefinition } from '../../../../shared/stages/stageCatalog'

// Keep the complete December source for reuse, including the unpublished days.
export const dailyLaunchDate = '2026-12-23'
export const isPublishedDay = (day: { date: string }) => day.date >= dailyLaunchDate

export function expandStandard(
  entry: z.infer<typeof standardEntry>,
  library?: ReadonlyMap<string, StageDefinition>,
) {
  return {
    date: entry.date,
    day: Number(entry.date.slice(-2)),
    ...resolveStage(entry.stageId, entry.modifierIds, library),
    squad: entry.squad.map((id): { id: string; name?: string } => ({ id })),
  }
}

const bundledMonth = z.strictObject({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  standard: z.array(standardEntry),
  is: z.array(openingEntry),
})

export function readBundledMonth(path: string, value: unknown) {
  const { month, standard, is } = bundledMonth.parse(value)
  const [year, m] = month.split('-').map(Number)
  const count = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const firstIS = month === '2026-12' ? 23 : 1
  const ordered = (entries: { date: string }[], first: number) =>
    entries.length === count - first + 1 &&
    entries.every((entry, i) => entry.date === month + '-' + String(first + i).padStart(2, '0'))
  if (path !== './months/' + month + '.json' || !ordered(standard, 1) || !ordered(is, firstIS))
    throw Error('Invalid bundled calendar: ' + path)
  return {
    month,
    standard: standard.map((entry) => expandStandard(entry)),
    is,
  }
}

const files = import.meta.glob('./months/*.json', {
  eager: true,
  import: 'default',
})
export const bundledMonths = Object.keys(files)
  .sort()
  .map((path) => readBundledMonth(path, files[path]))
