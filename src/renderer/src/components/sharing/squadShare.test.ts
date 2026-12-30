import { describe, expect, it } from 'vitest'
import type { Operator } from '../../../../shared/operators/operator'
import {
  formatSquadShareText,
  squadShareLabel,
  squadShareImageSlots,
  type SquadShareResult,
} from './squadShare'

const silverAsh: Operator = {
  id: 'silverash',
  name: 'SilverAsh',
  rarity: 6,
  class: 'Guard',
  subclass: { id: 'lord', name: 'Lord' },
  faction: { main: 'kjerag', affiliations: ['kjerag'] },
  availableOn: { cn: true, global: true },
  release: {
    cn: { date: null, yearGroup: null },
    global: { date: null, yearGroup: null },
  },
  acquisition: { family: 'standard', group: null },
  collaboration: null,
  alterGroup: null,
  mandatoryExclusivityGroup: null,
  imageFile: 'silverash.png',
}
const amiya: Operator = { ...silverAsh, id: 'amiya', name: 'Amiya', rarity: 5 }
const generatedAt = new Date(2026, 10, 13)

describe('squad sharing', () => {
  it('shares ordered Garrison stages, repeated assignments, empty stages, and missing operators', () => {
    expect(
      formatSquadShareText({
        mode: 'Garrison',
        generatedAt,
        members: [],
        garrison: {
          name: 'Event plan',
          duplicateOperatorsAllowed: true,
          stages: [
            { name: 'Stage A', members: [silverAsh, amiya] },
            {
              name: 'Stage B',
              members: [silverAsh, { id: 'missing', name: 'Unknown operator (missing)' }],
            },
            { name: 'Stage C', members: [] },
          ],
        },
      }),
    ).toBe(
      [
        'ZOOT Squad Dispatcher',
        'Garrison: Event plan',
        'Cross-stage duplicates: Allowed',
        '',
        '1. Stage A',
        '  1. 6* SilverAsh',
        '  2. 5* Amiya',
        '',
        '2. Stage B',
        '  1. 6* SilverAsh',
        '  2. Unknown operator (missing)',
        '',
        '3. Stage C',
        '  No operators assigned',
      ].join('\n'),
    )
  })

  it('shares only the concise IS setup and member names without Hope costs', () => {
    const result: SquadShareResult = {
      mode: 'IS Opening',
      generatedAt,
      members: [silverAsh, null, amiya],
      opening: {
        theme: 'IS3: Mizuki & Caerula Arbor',
        squad: 'Tactical Assault Squad',
        squadIconUrl: 'squad.png',
        voucherSet: 'As Your Heart Desires',
        voucherSetIconUrl: 'vouchers.png',
        startingHope: 8,
      },
    }
    expect(formatSquadShareText(result)).toBe(
      [
        'ZOOT Squad Dispatcher',
        'IS Starter',
        'Generated on 13 November 2026',
        'IS3: Mizuki & Caerula Arbor',
        'Tactical Assault Squad',
        'As Your Heart Desires',
        'Starting Hope: 8',
        '',
        'Members',
        '1. 6* SilverAsh',
        '2. 5* Amiya',
      ].join('\n'),
    )
    const dated = {
      ...result,
      opening: { ...result.opening!, challengeDate: '2026-12-24' },
    }
    expect(squadShareLabel(result)).toBe('IS Starter')
    expect(formatSquadShareText(dated)).not.toContain('Generated on')
    expect(squadShareLabel(dated)).toBe('Daily IS Run')
    expect(formatSquadShareText(dated)).toContain('Daily IS Run: 2026-12-24')
    expect(squadShareImageSlots(result).map(({ operator }) => operator)).toEqual([
      silverAsh,
      null,
      amiya,
    ])
  })

  it('formats the local generation date and numbers filled members in squad order', () => {
    expect(
      formatSquadShareText({
        mode: 'Standard Mode',
        generatedAt,
        members: [silverAsh, null, amiya],
      }),
    ).toBe(
      'ZOOT Squad Dispatcher\nStandard Dispatch\nGenerated on 13 November 2026\n\nMembers\n1. 6* SilverAsh\n2. 5* Amiya',
    )
  })

  it('places a Draft overflow operator in slot 12 with empty slots between filled cards', () => {
    const result: SquadShareResult = {
      mode: 'Draft Mode',
      generatedAt,
      members: [silverAsh, amiya],
      overflowStart: 1,
    }
    const slots = squadShareImageSlots(result)
    expect(slots).toHaveLength(12)
    expect(slots[0]).toEqual({ operator: silverAsh, isOverflow: false })
    expect(slots.slice(1, 11)).toEqual(Array(10).fill({ operator: null, isOverflow: false }))
    expect(slots[11]).toEqual({ operator: amiya, isOverflow: true })
    expect(formatSquadShareText(result)).toContain('\nDraft\n')
    expect(formatSquadShareText(result)).toContain('2. 5* Amiya')
  })

  it('keeps all drafted operators when a Rulebook allows multiple overflow slots', () => {
    const chen: Operator = { ...silverAsh, id: 'chen', name: "Ch'en" }
    const slots = squadShareImageSlots({
      mode: 'Draft Mode',
      generatedAt,
      members: [silverAsh, amiya, chen],
      overflowStart: 1,
    })
    expect(slots.slice(10)).toEqual([
      { operator: amiya, isOverflow: true },
      { operator: chen, isOverflow: true },
    ])
    expect(slots.flatMap(({ operator }) => (operator ? [operator] : []))).toEqual([
      silverAsh,
      amiya,
      chen,
    ])
  })
})

it('shares the selected Daily Challenge date, encounter, modifiers and members without completion status', () => {
  const text = formatSquadShareText({
    mode: 'Daily Challenge',
    generatedAt,
    members: [silverAsh, amiya],
    daily: {
      date: '2027-01-13',
      stage: '15-10',
      name: 'Dissociated Space',
      mode: 'Adverse',
      event: 'Chapter 15',
      condition: 'Enemies have greatly increased DEF.',
      modifiers: [
        {
          id: '1a',
          label: 'Level 1 A',
          text: 'Guard Operators cannot be deployed',
        },
      ],
      mapUrl: 'map.png',
      bosses: ['Boss name'],
    },
  })
  expect(text).toContain('Daily Challenge: 2027-01-13')
  expect(text).toContain('15-10 - Dissociated Space')
  expect(text).toContain('Mode: Adverse')
  expect(text).toContain('Level 1 A: Guard Operators cannot be deployed')
  expect(text).toContain('Boss: Boss name')
  expect(text).not.toContain('Completed')
  expect(text).toContain('1. 6* SilverAsh')
  expect(text).toContain('2. 5* Amiya')
  expect(text).not.toContain('Generated on')
})
