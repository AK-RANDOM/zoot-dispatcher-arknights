import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  dailyLogStatus,
  normalizeDailyChallengeLog,
  type DailyChallengeLogEntry,
} from './dailyChallengeLog'
import {
  appendDailyChallengeLog,
  setDailyChallengeCompleted,
  removeDailyChallengeLog,
  loadDailyChallengeLog,
  loadRendererPersistence,
  saveAppTheme,
  RENDERER_PERSISTENCE_KEY,
} from '../../persistence/rendererPersistence'
import DailyChallengeCalendar from './DailyChallengeCalendar'
import DailyChallengeEvidence from './DailyChallengeEvidence'

const attempted: DailyChallengeLogEntry = {
  id: 'a',
  date: '2027-01-14',
  loggedAt: '2026-12-19T12:00:00Z',
  outcome: 'Attempted',
  notes: 'S3 timing',
}
class MemoryStorage {
  values = new Map<string, string>()
  getItem(key: string) {
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.values.set(key, value)
  }
}
describe('Daily Challenge personal logging', () => {
  it('preserves multiple attempts, notes and other settings across reloads and removal', () => {
    const storage = new MemoryStorage()
    saveAppTheme('zoot', storage)
    appendDailyChallengeLog(attempted, storage)
    appendDailyChallengeLog(
      { ...attempted, id: 'b', outcome: 'Cleared', notes: 'Changed timing' },
      storage,
    )
    expect(loadDailyChallengeLog(storage)).toHaveLength(2)
    const reloaded = new MemoryStorage()
    reloaded.setItem(RENDERER_PERSISTENCE_KEY, storage.getItem(RENDERER_PERSISTENCE_KEY)!)
    expect(loadDailyChallengeLog(reloaded)[0].notes).toBe('S3 timing')
    expect(loadRendererPersistence(reloaded).theme).toBe('zoot')
    removeDailyChallengeLog('b', reloaded)
    expect(loadDailyChallengeLog(reloaded)).toEqual([attempted])
    expect(dailyLogStatus(loadDailyChallengeLog(reloaded), attempted.date)).toBe('Attempted')
  })
  it('toggles completion independently per day and persists an unchecked state', () => {
    const storage = new MemoryStorage()
    appendDailyChallengeLog(attempted, storage)
    expect(setDailyChallengeCompleted('2027-01-14', true, storage)).toBe(true)
    expect(setDailyChallengeCompleted('2027-01-15', true, storage)).toBe(true)
    expect(dailyLogStatus(loadDailyChallengeLog(storage), '2027-01-14')).toBe('Cleared')
    expect(setDailyChallengeCompleted('2027-01-14', false, storage)).toBe(true)
    expect(dailyLogStatus(loadDailyChallengeLog(storage), '2027-01-14')).not.toBe('Cleared')
    expect(dailyLogStatus(loadDailyChallengeLog(storage), '2027-01-15')).toBe('Cleared')
    expect(loadDailyChallengeLog(storage)).toContainEqual(attempted)
  })
  it('keeps IS clears separate from Standard on the same date', () => {
    const storage = new MemoryStorage()
    const date = '2026-12-23'
    expect(setDailyChallengeCompleted(date, true, storage)).toBe(true)
    expect(setDailyChallengeCompleted(date, true, storage, 'is-opening')).toBe(true)
    expect(loadDailyChallengeLog(storage)).toHaveLength(2)
    expect(setDailyChallengeCompleted(date, false, storage)).toBe(true)
    expect(loadDailyChallengeLog(storage).map((e) => e.mode)).toEqual(['is-opening'])
    expect(setDailyChallengeCompleted(date, false, storage, 'is-opening')).toBe(true)
    expect(loadDailyChallengeLog(storage)).toHaveLength(0)
  })
  it('reports failed storage writes without claiming the entry was saved', () => {
    const storage = new MemoryStorage()
    storage.setItem = () => {
      throw new Error('Storage full')
    }
    expect(appendDailyChallengeLog(attempted, storage)).toBe(false)
  })
  it('handles older saves, malformed entries and duplicate IDs', () => {
    expect(loadDailyChallengeLog(new MemoryStorage())).toEqual([])
    expect(
      normalizeDailyChallengeLog([
        null,
        {},
        attempted,
        attempted,
        { ...attempted, id: 'x', outcome: 'invalid' },
      ]),
    ).toEqual([attempted])
  })
  it('keeps cleared progress until that clear is removed and isolates dates', () => {
    const entries = [
      attempted,
      { ...attempted, id: 'b', outcome: 'Cleared' as const },
      { ...attempted, id: 'c', outcome: 'Attempted' as const },
    ]
    expect(dailyLogStatus(entries, attempted.date)).toBe('Cleared')
    expect(dailyLogStatus(entries, '2027-01-15')).toBeUndefined()
    const html = renderToStaticMarkup(
      <DailyChallengeCalendar date={attempted.date} onChange={() => {}} entries={entries} />,
    )
    expect(html).toContain('is-completed')
    expect(html).toContain('daily-weekday-short')
    expect(html).toContain('Thu')
  })
})
describe('Daily Challenge notification', () => {
  it('shows only the requested label', () => {
    const html = renderToStaticMarkup(<DailyChallengeEvidence />)
    expect(html).toContain('Stage not cleared')
    expect(html).not.toContain('<p>')
    expect(html).not.toContain('<details>')
    expect(html).not.toContain('<span')
    expect(renderToStaticMarkup(<DailyChallengeEvidence completed opening />)).not.toContain('✓')
  })
})
