import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { readDataPackage } from '../data-package/dataPackageReader'
import { expect } from 'vitest'

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

// Spread adjacent seeds across the first draw. Preserve the original unscaled solver fixtures.
export function simulationRandom(seed: number): () => number {
  return seededRandom(Math.imul(seed, 0x9e3779b1))
}

export const seeds = Array.from({ length: 100 }, (_, index) => index + 1)
const percentiles = [1, 10, 25, 50, 75, 90, 99]
export function report(name: string, times: number[], outcomes: unknown[]) {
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
  // Use the existing Chain retry and interaction budgets as regression ceilings.
  expect(values[5]).toBeLessThan(125)
  expect(values[6]).toBeLessThan(750)
}

export const { dataset } = await readDataPackage(
  await readFile(
    new URL('../../../resources/bundled-data/data-package.json', import.meta.url),
    'utf8',
  ),
)
