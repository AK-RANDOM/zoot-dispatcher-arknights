import { bundledMonths, isPublishedDay } from './challengeMonths'
import {
  isOpeningThemesForRegion,
  IS_OPENING_DIFFICULTIES,
  IS_VOUCHER_CLASSES,
  isOpeningSelectionCosts,
  isSquadArtUrl,
  isVoucherSetArtUrl,
} from '../../../../shared/is-starter/isStarter'
import { isOpeningPool } from '../../../../shared/is-starter/isStarterTemporaryOperators'
import type { Operator } from '../../../../shared/operators/operator'
import type { SquadShareResult } from '../../components/sharing/squadShare'
import { shiftChallengeDate } from './dailyChallenges'

// The source calendar starts December 23. Publish that opening on January 1.
function scheduled<T extends { date: string }>(day: T) {
  return { ...day, date: shiftChallengeDate(day.date, 9) }
}
const calendar = bundledMonths
  .flatMap((month) => month.is)
  .map(scheduled)
  .filter(isPublishedDay)
export function mergeOpenings(days: typeof calendar) {
  const byDate = new Map(calendar.map((day) => [day.date, day]))
  for (const day of days.map(scheduled)) if (isPublishedDay(day)) byDate.set(day.date, day)
  calendar.splice(
    0,
    calendar.length,
    ...Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)),
  )
  isDailyDates.splice(0, isDailyDates.length, ...calendar.map((day) => day.date))
}
export const isDailyDates = calendar.map((d) => d.date)
const themes = isOpeningThemesForRegion('global')
export function dailyOpening(date: string, operators: readonly Operator[]) {
  const day = calendar.find((d) => d.date === date)
  const theme = themes.find((t) => t.id === day?.themeId)
  const squad = theme?.squads.find((s) => s.id === day?.squadId)
  const voucher = theme?.voucherSets.find((v) => v.id === day?.voucherSetId)
  if (!day || !theme || !squad || !voucher) return null
  const pool = new Map(isOpeningPool(operators).map((o) => [o.id, o]))
  const members = day.operators.map((id) => pool.get(id) ?? null)
  const classes = IS_VOUCHER_CLASSES[voucher.id]
  const level = theme.number === 2 ? 0 : IS_OPENING_DIFFICULTIES[theme.id].maximum
  const costs = isOpeningSelectionCosts(members, theme, squad, voucher.id, level)
  const share: SquadShareResult | null = members.every(Boolean)
    ? {
        mode: 'IS Opening',
        generatedAt: new Date(),
        members,
        opening: {
          display: { theme, squad, voucher, costs },
          challengeDate: date,
          theme: 'IS' + theme.number + ': ' + theme.name,
          squad: squad.name,
          squadIconUrl: isSquadArtUrl(squad),
          voucherSet: voucher.name,
          voucherSetIconUrl: isVoucherSetArtUrl(voucher.id),
        },
      }
    : null
  return { theme, squad, voucher, members, classes, costs, share }
}
