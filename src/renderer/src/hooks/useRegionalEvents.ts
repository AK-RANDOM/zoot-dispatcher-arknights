import { useEffect, useState } from 'react'
import { displayEvents } from '../../../shared/localization/gameText'
import type { GarrisonEvent } from '../../../shared/garrison/garrisonEventCatalog'
import type { GameLocale, Operator, ReleaseServer } from '../../../shared/operators/operator'

// Operators and Garrison share one IPC read per localized roster and selection.
// A replacement roster starts a new set of reads, even with the same locale.
const catalogs = new WeakMap<readonly Operator[], Map<string, Promise<GarrisonEvent[]>>>()

export function loadRegionalEvents(
  operators: readonly Operator[],
  region: ReleaseServer,
  locale: GameLocale,
) {
  let entries = catalogs.get(operators)
  if (!entries) {
    entries = new Map()
    catalogs.set(operators, entries)
  }
  const key = region + ':' + locale
  const cached = entries.get(key)
  if (cached) return cached
  const request = window.desktop
    .getGarrisonEvents(region, locale)
    .then((events) => displayEvents(events, region, locale))
    .catch((error: unknown) => {
      entries.delete(key)
      throw error
    })
  entries.set(key, request)
  return request
}

interface Selection {
  operators: readonly Operator[]
  region: ReleaseServer
  locale: GameLocale
  events: GarrisonEvent[]
  error: string | null
}
const empty: GarrisonEvent[] = []

export function useRegionalEvents(
  operators: readonly Operator[] | undefined,
  region: ReleaseServer,
  locale: GameLocale,
  active = true,
) {
  const [result, setResult] = useState<Selection>()
  useEffect(() => {
    if (!active || !operators?.length) return
    let current = true
    const selection = { operators, region, locale }
    loadRegionalEvents(operators, region, locale).then(
      (events) => {
        if (current) setResult({ ...selection, events, error: null })
      },
      (reason: unknown) => {
        const error = reason instanceof Error ? reason.message : 'Event catalog unavailable.'
        if (current) setResult({ ...selection, events: empty, error })
      },
    )
    return () => {
      current = false
    }
  }, [operators, region, locale, active])
  if (
    result &&
    result.operators === operators &&
    result.region === region &&
    result.locale === locale
  )
    return { events: result.events, loading: false, error: result.error }
  return { events: empty, loading: true, error: null }
}
