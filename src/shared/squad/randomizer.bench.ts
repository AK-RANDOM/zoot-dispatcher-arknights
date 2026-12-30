import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { readDataPackage } from '../data-package/dataPackageReader'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONSTRAINTS, type RandomizerConstraints } from './constraints'
import type { Operator, OperatorClass, OperatorRarity } from '../operators/operator'
import { measureConstraintSearch, generateSquad, drawChainSquad } from './randomizer'

function operator(
  id: string,
  rarity: OperatorRarity,
  operatorClass: OperatorClass,
  extras: Partial<Operator> = {},
): Operator {
  return {
    id,
    name: id,
    rarity,
    class: operatorClass,
    subclass: { id: 'benchmark', name: 'Benchmark' },
    faction: { main: 'rhodes', affiliations: ['rhodes'] },
    availableOn: { cn: true, global: true },
    release: {
      cn: { date: '2024-01-01', yearGroup: 5 },
      global: { date: '2024-01-01', yearGroup: 5 },
    },
    acquisition: { family: 'standard', group: null },
    collaboration: null,
    alterGroup: null,
    mandatoryExclusivityGroup: null,
    imageFile: `operators/${id}.png`,
    ...extras,
  }
}

const classes: OperatorClass[] = [
  'Vanguard',
  'Guard',
  'Defender',
  'Sniper',
  'Caster',
  'Medic',
  'Supporter',
  'Specialist',
]
const rarities: OperatorRarity[] = [1, 2, 3, 4, 5, 6]

const broadPool = Array.from({ length: 96 }, (_, index) =>
  operator(
    `char_bench_${index}`,
    rarities[Math.floor(index / classes.length) % rarities.length],
    classes[index % classes.length],
  ),
)

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

interface PerformanceCase {
  name: string
  expected: boolean
  operators: Operator[]
  constraints: RandomizerConstraints
}

const cases: PerformanceCase[] = [
  {
    expected: true,
    name: 'easy default',
    operators: broadPool,
    constraints: { ...DEFAULT_CONSTRAINTS, squadSize: 12 },
  },
  {
    expected: true,
    name: 'moderately constrained',
    operators: broadPool,
    constraints: {
      ...DEFAULT_CONSTRAINTS,
      squadSize: 12,
      class: {
        Guard: { min: 2, max: 3 },
        Medic: { min: 1, max: 2 },
        Sniper: { min: 1, max: 3 },
      },
      rarity: {
        6: { min: 2, max: 4 },
        5: { min: 2, max: 5 },
        4: { min: 1, max: 5 },
      },
    },
  },
  {
    expected: true,
    name: 'highly constrained satisfiable',
    operators: broadPool,
    constraints: {
      ...DEFAULT_CONSTRAINTS,
      squadSize: 8,
      class: {
        Guard: { min: 2, max: 2 },
        Caster: { min: 2, max: 2 },
        Medic: { min: 2, max: 2 },
        Sniper: { min: 2, max: 2 },
      },
      slots: [
        { rarities: [6], classes: ['Guard', 'Caster'] },
        { rarities: [5], classes: ['Guard', 'Caster'] },
        { rarities: [4], classes: ['Medic', 'Sniper'] },
        { rarities: [3], classes: ['Medic', 'Sniper'] },
        ...DEFAULT_CONSTRAINTS.slots.slice(4),
      ],
    },
  },
  {
    expected: false,
    name: 'impossible exclusivity',
    operators: broadPool.map((item) =>
      item.class === 'Guard' ? { ...item, mandatoryExclusivityGroup: 'benchmark-guards' } : item,
    ),
    constraints: {
      ...DEFAULT_CONSTRAINTS,
      squadSize: 6,
      slots: [
        { rarities: [], classes: ['Guard'] },
        { rarities: [], classes: ['Guard'] },
        ...DEFAULT_CONSTRAINTS.slots.slice(2),
      ],
    },
  },
  {
    expected: true,
    name: 'adversarial narrow slots',
    operators: broadPool,
    constraints: {
      ...DEFAULT_CONSTRAINTS,
      squadSize: 12,
      rarity: {
        6: { min: 3, max: 3 },
        5: { min: 3, max: 3 },
        4: { min: 3, max: 3 },
        3: { min: 3, max: 3 },
      },
      slots: Array.from({ length: 12 }, (_, index) => ({
        rarities: [3, 4, 5, 6] as OperatorRarity[],
        classes: [classes[index % 4], classes[(index + 1) % 4]],
      })),
    },
  },
]

const seeds = Array.from({ length: 100 }, (_, index) => index + 1)
const percentiles = [1, 10, 25, 50, 75, 90, 99]
function report(name: string, times: number[], outcomes: unknown[]) {
  times.sort((a, b) => a - b)
  const values = percentiles.map((p) => times[Math.ceil((times.length * p) / 100) - 1])
  const digest = createHash('sha256').update(JSON.stringify(outcomes)).digest('hex').slice(0, 12)
  console.log(
    'BENCH',
    name,
    'P1/P10/P25/P50/P75/P90/P99 ms',
    values.map((t) => t.toFixed(3)).join(' '),
    'outcomes',
    digest,
  )
  // Chain retries a search after 125 ms and ends the interactive operation at 750 ms.
  expect(values[5]).toBeLessThan(125)
  expect(values[6]).toBeLessThan(750)
}
describe('constraint solver performance', () => {
  for (const scenario of cases) {
    for (const [slots, ordering] of [
      ['static', 'random'],
      ['dynamic', 'deficit'],
    ] as const) {
      const name = scenario.name + ' ' + slots + '/' + ordering
      it(
        name,
        () => {
          const times: number[] = [],
            outcomes: boolean[] = []
          for (const seed of seeds) {
            const random = seededRandom(seed)
            const start = performance.now()
            const result = measureConstraintSearch(
              scenario.operators,
              scenario.constraints,
              random,
              slots,
              ordering,
            )
            times.push(performance.now() - start)
            outcomes.push(result.solved)
            expect(result.stats.exhausted, 'seed ' + seed).toBe(false)
            expect(result.solved, 'seed ' + seed).toBe(scenario.expected)
          }
          report(name, times, outcomes)
        },
        30000,
      )
    }
  }
})

const { dataset } = await readDataPackage(
  await readFile(
    new URL('../../../resources/bundled-data/data-package.json', import.meta.url),
    'utf8',
  ),
)
const base = { ...DEFAULT_CONSTRAINTS, squadSize: 12 }
const tight = {
  ...base,
  class: { Guard: { min: 2, max: 3 }, Medic: { min: 1, max: 2 } },
  rarity: { 6: { min: 2, max: 4 } },
}
const last = generateSquad(dataset.operators, base, seededRandom(42))

describe('production draws on the prepared roster', () => {
  for (const run of [generateSquad, drawChainSquad]) {
    for (const [label, pool, rules] of [
      ['broad', dataset.operators, base],
      ['bounds', dataset.operators, tight],
      ['last12', last, base],
      ['short', last.slice(1), base],
    ] as const) {
      const name = run.name + '-' + label
      it(
        name,
        () => {
          const times: number[] = [],
            outcomes: (string[] | string)[] = []
          const poolIds = new Set(pool.map((op) => op.id))
          for (const seed of seeds) {
            const random = seededRandom(seed)
            const start = performance.now()
            let squad: Operator[]
            try {
              squad = run(pool, rules, random)
            } catch (error) {
              times.push(performance.now() - start)
              if (label !== 'short' || !(error instanceof Error)) throw error
              expect(error.message).toMatch(
                run === generateSquad ? /Only 11 eligible/ : /No replacements satisfy/,
              )
              outcomes.push(error.message)
              continue
            }
            times.push(performance.now() - start)
            expect(label).not.toBe('short')
            const ids = squad.map((op) => op.id)
            expect(ids).toHaveLength(12)
            expect(new Set(ids).size).toBe(12)
            expect(ids.every((id) => poolIds.has(id))).toBe(true)
            expect(run(pool, rules, seededRandom(seed)).map((op) => op.id)).toEqual(ids)
            if (label === 'bounds') {
              for (const [key, min, max] of [
                ['Guard', 2, 3],
                ['Medic', 1, 2],
                [6, 2, 4],
              ] as const) {
                const count = squad.filter((op) => op.class === key || op.rarity === key).length
                expect(count).toBeGreaterThanOrEqual(min)
                expect(count).toBeLessThanOrEqual(max)
              }
            }
            outcomes.push(ids)
          }
          report(name, times, outcomes)
        },
        30000,
      )
    }
  }
})
