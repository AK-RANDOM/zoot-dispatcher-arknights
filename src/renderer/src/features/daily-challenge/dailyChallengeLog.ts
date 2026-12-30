export const dailyLogOutcomes = ['Attempted', 'Cleared', 'Skipped'] as const
export type DailyLogOutcome = (typeof dailyLogOutcomes)[number]
export interface DailyChallengeLogEntry {
  mode?: 'is-opening'
  id: string
  date: string
  loggedAt: string
  outcome: DailyLogOutcome
  notes: string
}
export function normalizeDailyChallengeLog(value: unknown): DailyChallengeLogEntry[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  return value
    .filter((entry): entry is DailyChallengeLogEntry => {
      if (!entry || typeof entry !== 'object') return false
      const e = entry as Partial<DailyChallengeLogEntry>
      if (
        typeof e.id !== 'string' ||
        !e.id ||
        seen.has(e.id) ||
        typeof e.date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
        typeof e.loggedAt !== 'string' ||
        !Number.isFinite(Date.parse(e.loggedAt)) ||
        !dailyLogOutcomes.includes(e.outcome as DailyLogOutcome) ||
        typeof e.notes !== 'string'
      )
        return false
      seen.add(e.id)
      return true
    })
    .map((e) => ({
      ...(e.mode === 'is-opening' ? { mode: 'is-opening' as const } : {}),
      id: e.id,
      date: e.date,
      loggedAt: e.loggedAt,
      outcome: e.outcome,
      notes: e.notes.slice(0, 4000),
    }))
}
export function dailyLogStatus(
  entries: readonly DailyChallengeLogEntry[],
  date: string,
): DailyLogOutcome | undefined {
  const matching = entries.filter((e) => e.date === date)
  if (matching.some((e) => e.outcome === 'Cleared')) return 'Cleared'
  return matching.at(-1)?.outcome
}
