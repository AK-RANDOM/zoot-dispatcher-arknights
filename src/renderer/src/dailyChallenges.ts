import december from './decemberDailyChallenges.json'
import january from './januaryDailyChallenges.json'

type ChallengeDay = Omit<
  (typeof january.calendar)[number],
  'bosses' | 'modifiers' | 'condition'
> & {
  condition: string | null
  bosses: { id: string; name: string; artwork: string }[]
  modifiers: { id: string; label: string; text: string }[]
}
export const dailyChallenges: ChallengeDay[] = [
  ...december.calendar.map((entry) => ({
    ...entry,
    modifiers: [] as { id: string; label: string; text: string }[],
  })),
  ...january.calendar,
].sort((left, right) => left.date.localeCompare(right.date))

export const challengeByDate = new Map(dailyChallenges.map((entry) => [entry.date, entry]))
export const firstChallengeDate = dailyChallenges[0].date
export let lastChallengeDate = dailyChallenges[dailyChallenges.length - 1].date

export function mergeChallengeDays(days: typeof dailyChallenges) {
  for (const day of days) challengeByDate.set(day.date, day)
  dailyChallenges.splice(
    0,
    dailyChallenges.length,
    ...Array.from(challengeByDate.values()).sort((a, b) => a.date.localeCompare(b.date)),
  )
  lastChallengeDate = dailyChallenges[dailyChallenges.length - 1].date
}

export function dateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function parseChallengeDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function shiftChallengeDate(value: string, offset: number): string {
  const date = parseChallengeDate(value)
  date.setDate(date.getDate() + offset)
  return dateKey(date)
}

// EN resets at 18:00 in Jakarta (11:00 UTC), independent of the device timezone.
const resetOffset = 11 * 60 * 60 * 1000
const dayMs = 24 * 60 * 60 * 1000

export function challengeToday(now = new Date()): string {
  return new Date(now.getTime() - resetOffset).toISOString().slice(0, 10)
}

export function untilChallengeReset(now = new Date()): number {
  return dayMs - ((now.getTime() - resetOffset) % dayMs)
}

export function challengeAvailable(date: string, today: string): boolean {
  return date <= today && challengeByDate.has(date)
}

export function initialChallengeDate(now = new Date()): string | null {
  const today = challengeToday(now)
  return dailyChallenges.filter((day) => day.date <= today).at(-1)?.date ?? null
}
