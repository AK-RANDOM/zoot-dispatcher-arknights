import { it, expect } from 'vitest'
import { dailyOpening, isDailyDates } from './dailyISStarter'
import { bundledMonths } from './challengeMonths'
import { formatSquadShareText } from '../../components/sharing/squadShare'
import type { Operator } from '../../../../shared/operators/operator'
import { shiftChallengeDate } from './dailyChallenges'

const calendar = bundledMonths.flatMap((month) => month.is)

it('starts the IS7 sequence on January 1 and the locked January lineup, with fixed vouchers', () => {
  expect(isDailyDates).toEqual([
    ...Array.from({ length: 9 }, (_, i) => shiftChallengeDate('2027-01-01', i)),
    ...Array.from({ length: 31 }, (_, i) => shiftChallengeDate('2027-01-10', i)),
  ])
  expect(calendar[0].operators).toContain('char_4229_aphris')
  expect(dailyOpening('2027-01-09', [])?.squad.name).toBe('Geological Investigation Squad')
  for (const d of calendar) {
    const opening = dailyOpening(shiftChallengeDate(d.date, 9), [])!
    expect(opening.classes).toHaveLength(3)
    expect(d.operators).toHaveLength(3)
    if (d.date.startsWith('2026')) expect(opening.theme.number).toBe(7)
    expect(opening.share).toBeNull()
  }
})
it('resolves the reserve in the reshuffled opening and shares the date without setup controls', () => {
  const date = '2027-01-28'
  const team = calendar.find((d) => shiftChallengeDate(d.date, 9) === date)!.operators
  expect(team[0]).toBe('char_504_rguard')
  const operators = team.slice(1).map(
    (id) =>
      ({
        id,
        name: id,
        rarity: 4,
        class: 'Medic',
        subclass: { id: 'test' },
      }) as Operator,
  )
  const opening = dailyOpening(date, operators)!
  expect(opening.members[0]?.name).toBe('Reserve Operator - Melee')
  expect(opening.costs[0]).toBe(0)
  const text = formatSquadShareText(opening.share!)
  expect(text).toContain(date)
  expect(text).not.toContain('Completed')
  expect(opening.share?.opening).not.toHaveProperty('completed')
  expect(text).not.toContain('starting Hope')
})
