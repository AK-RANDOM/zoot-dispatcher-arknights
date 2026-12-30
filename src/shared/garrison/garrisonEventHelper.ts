import {
  GARRISON_CHAPTER_HELPER_IDS,
  GARRISON_EXPLICIT_EVENT_HELPER_IDS,
} from '../data-pipeline/dataCorrections.ts'
export {
  GARRISON_CHAPTER_HELPER_IDS,
  GARRISON_EXPLICIT_EVENT_HELPER_IDS,
} from '../data-pipeline/dataCorrections.ts'
import type { Operator, ReleaseServer } from '../operators/operator'
import type { GarrisonEvent } from './garrisonEventCatalog'
import { operatorIndex } from '../operators/operatorIndex.ts'

const ONE_DAY_MS = 86_400_000

/** A game-data activity timestamp and operator release date can differ by a day across timezones. */
function releaseDay(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const dateMs = Date.parse(`${date}T00:00:00Z`)
  return Number.isFinite(dateMs) ? dateMs / ONE_DAY_MS : null
}

interface Candidate {
  operator: Operator
  order: number
}
interface RegionalIndex {
  eligible: Map<string, Operator>
  days: Map<number, Candidate[]>
  results: Map<string, Operator | null>
}
const datasets = new WeakMap<ReturnType<typeof operatorIndex>, Map<ReleaseServer, RegionalIndex>>()

function regionalIndex(operators: readonly Operator[], region: ReleaseServer): RegionalIndex {
  const identity = operatorIndex(operators)
  let regions = datasets.get(identity)
  if (!regions) datasets.set(identity, (regions = new Map()))
  let index = regions.get(region)
  if (!index) {
    index = { eligible: new Map(), days: new Map(), results: new Map() }
    operators.forEach((operator, order) => {
      if (operator.rarity !== 6 || !operator.availableOn[region]) return
      if (!index!.eligible.has(operator.id)) index!.eligible.set(operator.id, operator)
      const day = releaseDay(operator.release[region].date ?? '')
      if (day === null) return
      const candidates = index!.days.get(day) ?? []
      candidates.push({ operator, order })
      index!.days.set(day, candidates)
    })
    regions.set(region, index)
  }
  return index
}

/**
 * Resolve a portrait by source-region *original* event date, not its localized
 * name, and never by the operator pool's current filters or appearance options.
 * For simultaneous new 6★ releases, the limited one is representative.
 * When no release reasonably matches an event, return null instead of
 * displaying an unrelated operator.
 */
export function garrisonEventHelperOperator(
  event: GarrisonEvent | null | undefined,
  operators: readonly Operator[],
  region: ReleaseServer,
): Operator | null {
  if (!event) return null
  const index = regionalIndex(operators, region)
  const key = JSON.stringify([
    event.id,
    event.group,
    event.releaseTime,
    event.limitedOperatorIds ?? null,
  ])
  if (index.results.has(key)) return index.results.get(key)!
  const result = selectRepresentative(event, operators, index)
  // Event inputs can change in editors. Keep each dataset's memo bounded.
  if (index.results.size >= 1024) index.results.clear()
  index.results.set(key, result)
  return result
}

function selectRepresentative(
  event: GarrisonEvent,
  operators: readonly Operator[],
  index: RegionalIndex,
): Operator | null {
  if (event.group === 'main') {
    const match = /^main:(\d+)$/.exec(event.id)
    const chapter = match ? Number(match[1]) : NaN
    const id = GARRISON_CHAPTER_HELPER_IDS[chapter]
    if (id) return operatorIndex(operators).byId.get(id) ?? null
  }

  // Canonical event identity wins over inferred date proximity. This also
  // covers CN event metadata where the timestamp differs from Ash's debut.
  const explicitId = GARRISON_EXPLICIT_EVENT_HELPER_IDS[event.id.toLowerCase()]
  if (explicitId) {
    return index.eligible.get(explicitId) ?? null
  }

  // Live limited banners identify their headline operator even when a dataset
  // still has a preload date or an outdated acquisition classification.
  if (event.limitedOperatorIds?.length) {
    for (const id of event.limitedOperatorIds) {
      const operator = index.eligible.get(id)
      if (operator) return operator
    }
    return null
  }

  if (event.releaseTime === null || !Number.isFinite(event.releaseTime)) return null
  const day = Math.floor((event.releaseTime * 1000) / ONE_DAY_MS)
  const candidates = [-1, 0, 1]
    .flatMap((offset) =>
      (index.days.get(day + offset) ?? []).map((candidate) => ({
        ...candidate,
        distance: Math.abs(offset),
      })),
    )
    .sort(
      (a, b) =>
        Number(b.operator.acquisition.family === 'limited') -
          Number(a.operator.acquisition.family === 'limited') ||
        a.distance - b.distance ||
        a.operator.id.localeCompare(b.operator.id) ||
        a.order - b.order,
    )
  return candidates[0]?.operator ?? null
}
