import december from './decemberDailyChallenges.json'
import january from './januaryDailyChallenges.json'

export const dailyChallenges = [
  ...december.calendar.map((entry) => ({
    ...entry,
    modifiers: [] as { id: string; label: string; text: string }[],
  })),
  ...january.calendar,
].sort((left, right) => left.date.localeCompare(right.date))

export const challengeByDate = new Map(dailyChallenges.map((entry) => [entry.date, entry]))
export const firstChallengeDate = dailyChallenges[0].date
export const lastChallengeDate = dailyChallenges[dailyChallenges.length - 1].date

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

export function initialChallengeDate(now = new Date()): string {
  const today = dateKey(now)
  return challengeByDate.has(today) ? today : firstChallengeDate
}
