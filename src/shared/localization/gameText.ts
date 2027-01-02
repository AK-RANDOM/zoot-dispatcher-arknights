import type { GameLocale, OperatorDataset } from '../operators/operator'
import type { GarrisonEvent } from '../garrison/garrisonEventCatalog'
import { localizeOperatorDataset } from '../operators/gameLocalization'
import wiki from './data/wiki.json'

type Entry = { original: string; text: string }
type Entries = Partial<
  Record<'operators' | 'events' | 'stages' | 'challenge', Record<string, Entry>>
>
type Sources = Partial<Record<GameLocale, Entries>>

export function regionalText(
  locale: GameLocale,
  kind: 'stages' | 'events' | 'challenge',
  id: string,
  original: string,
  sources: Sources = wiki,
): string | undefined {
  if (locale === 'cn') return undefined
  const entry = sources[locale]?.[kind]?.[id]
  return entry && entry.original === original ? entry.text : undefined
}

// Resolve only the canonical CN source string that was reviewed. A replacement
// package's own localized string always wins, even with an older bundled wiki.
export function displayOperators(
  dataset: OperatorDataset,
  locale: GameLocale,
  sources: Sources = wiki,
) {
  const localized = localizeOperatorDataset(dataset, locale)
  const rows = sources[locale]?.operators
  if (!rows || locale === 'cn') return localized
  const catalogs = dataset.localizations
  return {
    ...localized,
    operators: localized.operators.map((op) => {
      const entry = rows[op.id]
      if (
        !entry ||
        !op.availableOn.cn ||
        op.availableOn.global ||
        catalogs?.[locale]?.operatorNames[op.id]?.trim() ||
        catalogs?.en?.operatorNames[op.id]?.trim() ||
        catalogs?.cn?.operatorNames[op.id] !== entry.original
      )
        return op
      return { ...op, name: entry.text }
    }),
  }
}

export function displayEvents(
  events: GarrisonEvent[],
  region: string,
  locale: GameLocale,
  sources: Sources = wiki,
) {
  const rows = sources[locale]?.events
  if (!rows || region !== 'cn' || locale === 'cn') return events
  return events.map((event) => {
    const entry = rows[event.id]
    return entry && event.name === entry.original ? { ...event, name: entry.text } : event
  })
}
