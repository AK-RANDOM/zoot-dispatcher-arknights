import { expect, it } from 'vitest'
import { dailyChallenges } from './dailyChallenges'
import dataset from '../../../../../resources/bundled-data/operators/operators.json'

const december = dailyChallenges.filter((day) => day.date.startsWith('2026-12'))
const january = dailyChallenges.filter((day) => day.date.startsWith('2027-01'))
const members = (day: number) => january[day - 1].squad
const names = (day: number) => members(day).map((operator) => operators.get(operator.id)?.name)
const operators = new Map(dataset.operators.map((operator) => [operator.id, operator]))

it('ships the approved January squads with complete operator data and no monthly duplicates', () => {
  const picks = january.flatMap((challenge) => challenge.squad)
  expect(picks).toHaveLength(253)
  expect(new Set(picks.map((operator) => operator.id)).size).toBe(picks.length)
  for (const operator of picks) expect(operators.has(operator.id), operator.id).toBe(true)
  expect(names(14)).toEqual(['Mechanist'])
})

it('retains all five approved squad revisions', () => {
  expect(names(6)).toContain('Indra')
  expect(names(6)).not.toContain("Ho'olheyak")
  expect(members(6).every((operator) => operators.get(operator.id)?.class === 'Guard')).toBe(true)
  expect(names(19)).toContain('Ashlock')
  expect(names(19)).not.toContain('Bryophyta')
  expect(names(20)).toEqual(expect.arrayContaining(['Zima', 'Surfer', 'Fang the Fire-Sharpened']))
  for (const removed of ['Yato', 'GALLUS²', 'Beehunter']) expect(names(20)).not.toContain(removed)
  expect(names(22)).toEqual(
    expect.arrayContaining(['Ifrit', 'Mutsumi Wakaba', 'Typhon', 'Degenbrecher', 'Poncirus']),
  )
  expect(january[21].modifiers.map((modifier) => modifier.id)).toEqual(['1b', '2a'])
  expect(names(31)).toContain('Odda')
  expect(names(31)).not.toContain('Hibiscus')
  const sarkaz = Object.entries(dataset.raceLabels).find(([, label]) => label === 'Sarkaz')?.[0]
  expect(sarkaz).toBeTruthy()
  expect(
    members(31).every((operator) =>
      operators.get(operator.id)?.raceIds.some((race) => race === sarkaz),
    ),
  ).toBe(true)
})

it('keeps January event families and bosses outside the December rotation', () => {
  const decemberEvents = new Set(
    december.filter((day) => !day.eventTitle.startsWith('Chapter ')).map((day) => day.eventTitle),
  )
  const decemberBosses = new Set(december.flatMap((day) => day.bosses.map((boss) => boss.id)))
  for (const challenge of january) {
    if (!challenge.eventTitle.startsWith('Chapter ')) {
      expect(decemberEvents.has(challenge.eventTitle), challenge.stage).toBe(false)
    }
    for (const boss of challenge.bosses) expect(decemberBosses.has(boss.id), boss.name).toBe(false)
  }
})
