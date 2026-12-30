import { type OperatorPreferences } from '../../../shared/operators/operatorPool'

import { type SquadHistory } from '../../../shared/history/squadHistory'
import {
  RENDERER_PERSISTENCE_KEY,
  RENDERER_PERSISTENCE_VERSION,
  RendererPersistenceState,
  StorageLike,
} from './rendererPersistenceTypes'
import {
  cloneJson,
  createDefaultRendererPersistenceState,
  normalizeRendererPersistence,
  parseJson,
  migrateLegacyRendererPersistence,
} from './rendererPersistenceMigration'

export const rendererPersistenceCache = new WeakMap<
  StorageLike,
  { serialized: string | null; state: RendererPersistenceState }
>()

export const observedBrowserStorages = new WeakSet<StorageLike>()

export const serializedValues = new WeakMap<object, string>()

export function serializeValue(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  const cached = serializedValues.get(value)
  if (cached !== undefined) return cached
  const serialized = JSON.stringify(value)
  serializedValues.set(value, serialized)
  return serialized
}

export function serializeSection(key: keyof RendererPersistenceState, value: unknown): string {
  if (key !== 'squadHistory') return serializeValue(value)
  const history = value as SquadHistory
  // Cache entry fragments, not another complete copy of the large History payload.
  return `{"version":${history.version},"entries":[${history.entries.map(serializeValue).join(',')}]}`
}

export function sameSection(
  key: keyof RendererPersistenceState,
  value: unknown,
  previous: unknown,
): boolean {
  if (value === previous) return true
  if (key !== 'squadHistory') return serializeValue(value) === serializeValue(previous)
  const next = value as SquadHistory
  const current = previous as SquadHistory
  return (
    next.version === current.version &&
    next.entries.length === current.entries.length &&
    next.entries.every(
      (entry, index) =>
        entry === current.entries[index] ||
        serializeValue(entry) === serializeValue(current.entries[index]),
    )
  )
}

export function serializeState(state: RendererPersistenceState): string {
  return `{${(Object.keys(state) as (keyof RendererPersistenceState)[])
    .map((key) => `${JSON.stringify(key)}:${serializeSection(key, state[key])}`)
    .join(',')}}`
}

export function observeBrowserStorage(storage: StorageLike): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.addEventListener !== 'function' ||
    storage !== window.localStorage
  )
    return false
  if (!observedBrowserStorages.has(storage)) {
    observedBrowserStorages.add(storage)
    window.addEventListener('storage', (event) => {
      if (
        (event.storageArea === storage || event.storageArea === null) &&
        (event.key === RENDERER_PERSISTENCE_KEY || event.key === null)
      )
        rendererPersistenceCache.delete(storage)
    })
  }
  return true
}

export function readRendererPersistence(
  storage: StorageLike = window.localStorage,
): RendererPersistenceState {
  try {
    // App writes refresh the cache synchronously; other tabs invalidate it by event.
    // Injected storage adapters retain read-through behavior for external mutations.
    const browserStorage = observeBrowserStorage(storage)
    const cached = rendererPersistenceCache.get(storage)
    if (browserStorage && cached) return cached.state
    const serialized = storage.getItem(RENDERER_PERSISTENCE_KEY)
    if (cached && cached.serialized === serialized) return cached.state
    const raw = parseJson(serialized)
    if (
      raw &&
      typeof raw === 'object' &&
      (raw as { version?: unknown }).version === RENDERER_PERSISTENCE_VERSION
    ) {
      const state = normalizeRendererPersistence(raw)
      rendererPersistenceCache.set(storage, { serialized, state })
      return state
    }
    const migrated = migrateLegacyRendererPersistence(storage)
    const migratedJson = JSON.stringify(migrated)
    storage.setItem(RENDERER_PERSISTENCE_KEY, migratedJson)
    rendererPersistenceCache.set(storage, {
      serialized: migratedJson,
      state: migrated,
    })
    return migrated
  } catch {
    return createDefaultRendererPersistenceState()
  }
}

export function loadRendererPersistence(storage?: StorageLike): RendererPersistenceState {
  return cloneJson(readRendererPersistence(storage))
}

export function loadRendererOperatorPreferences(storage?: StorageLike): OperatorPreferences {
  return cloneJson(readRendererPersistence(storage).operatorPreferences)
}

export function saveRendererPersistence(
  state: RendererPersistenceState,
  storage: StorageLike = window.localStorage,
): void {
  try {
    persistNormalizedState(normalizeRendererPersistence(state), storage)
  } catch {
    // Preserve the existing best-effort save contract for unavailable/invalid storage.
  }
}

export function persistNormalizedState(
  state: RendererPersistenceState,
  storage: StorageLike,
  previousSerialized?: string | null,
): void {
  try {
    const serialized = serializeState(state)
    const previous =
      previousSerialized === undefined
        ? storage.getItem(RENDERER_PERSISTENCE_KEY)
        : previousSerialized
    if (previous !== serialized) {
      storage.setItem(RENDERER_PERSISTENCE_KEY, serialized)
    }
    rendererPersistenceCache.set(storage, { serialized, state })
  } catch {
    // Renderer state remains usable for the current session when storage is unavailable.
  }
}

export function updateRendererPersistence(
  mutate: (state: RendererPersistenceState) => RendererPersistenceState,
  storage: StorageLike = window.localStorage,
): RendererPersistenceState {
  const next = normalizeRendererPersistence(mutate(loadRendererPersistence(storage)))
  persistNormalizedState(next, storage ?? window.localStorage)
  // Callers may edit returned snapshots without mutating the shared read cache.
  return cloneJson(next)
}

export function updateNormalizedSections(
  patch: (current: Readonly<RendererPersistenceState>) => Partial<RendererPersistenceState>,
  storage: StorageLike = window.localStorage,
): void {
  try {
    const stored = storage.getItem(RENDERER_PERSISTENCE_KEY)
    // Rebase on another tab's latest save, even if its storage event is still queued.
    if (rendererPersistenceCache.get(storage)?.serialized !== stored) {
      rendererPersistenceCache.delete(storage)
    }
    const current = readRendererPersistence(storage)
    const changes = patch(current)
    const next = { ...current }
    let changed = false
    for (const key of Object.keys(changes) as (keyof RendererPersistenceState)[]) {
      const value = changes[key]
      if (sameSection(key, value, current[key])) continue
      Object.assign(next, { [key]: value })
      changed = true
    }
    if (changed) persistNormalizedState(next, storage, stored)
  } catch {
    // Keep the existing best-effort save behavior if storage is unavailable.
  }
}
