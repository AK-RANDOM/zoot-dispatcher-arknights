import { describe, it, expect, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import AccountCardLoadout from '../../../components/operators/AccountCardLoadout'
import { normalizeRendererPersistence } from '../../../persistence/rendererPersistence'
import { rollLoadouts } from './standardLoadouts'
import data from '../../../assets/standard-loadouts.json'
import roster from '../../../../../../resources/bundled-data/operators/operators.json'

const on = { skills: true, modules: true, special: false }
const off = { skills: false, modules: false, special: false }
const kal = { id: 'char_003_kalts', rarity: 6 } as const
const last = { skill: () => 0.99, module: () => 0.99 }
const roll = (id: string, options = on) =>
  rollLoadouts([{ ...kal, id }], options, [], undefined, last)[0]
describe('Standard post-roll loadouts', () => {
  it('covers the bundled roster and revision', () => {
    expect(data.revision).toBe(roster.sources.gamedataCnCommit)
    expect(Object.keys(data.forms).sort()).toEqual(roster.operators.map((o) => o.id).sort())
  })
  it('keeps Delta standard, gates mixed specials and allows special-only forms', () => {
    expect(roll(kal.id)?.equippedModule?.type).toBe('phy-y')
    expect(roll(kal.id, { ...on, special: true })?.equippedModule?.type).toBe('isw-a')
    expect(roll('char_4230_mcnist')?.equippedModule?.type).toMatch(/-a$/)
    expect(roll('char_249_mlyss')?.equippedModule?.type).toBe('tac-d')
    expect(roll('char_4231_clemnt')?.equippedModule?.type).toBe('original')
  })
  it('uses form-specific skills and modules and handles zero and one skill', () => {
    expect(roll('char_1001_amiya2')).toMatchObject({
      selectedSkill: { slot: 2, id: 'skchr_amiya2_2' },
      equippedModule: { type: 'aft-x' },
    })
    expect(rollLoadouts([{ id: 'char_502_nblade', rarity: 2 }], on)[0]).toEqual({})
    expect(rollLoadouts([{ id: 'char_123_fang', rarity: 3 }], on)[0]?.selectedSkill?.slot).toBe(1)
  })
  it('rerolls only targeted slots even when the same operator returns', () => {
    const rng = { skill: vi.fn(() => 0), module: vi.fn(() => 0) }
    const squad = [kal, { ...kal, id: 'char_222_bpipe' }]
    const before = rollLoadouts(squad, on, [], undefined, last)
    const after = rollLoadouts(squad, on, before, [0], rng)
    expect(after[1]).toBe(before[1])
    expect(after[0]?.selectedSkill?.slot).toBe(1)
    expect(before[0]?.selectedSkill?.slot).toBe(3)
    expect(rng.skill).toHaveBeenCalledTimes(1)
    expect(rng.module).toHaveBeenCalledTimes(1)
    expect(rollLoadouts(squad, off, after, [0])).toEqual([undefined, before[1]])
  })
  it('does not consume disabled streams or operator randomness', () => {
    const rng = { skill: vi.fn(() => 0.4), module: vi.fn(() => 0.6) }
    const spy = vi.spyOn(Math, 'random')
    try {
      expect(rollLoadouts([kal], off)).toEqual([])
      rollLoadouts([kal], on)
      rollLoadouts([kal], { ...on, skills: false }, [], undefined, rng)
      expect(rng.skill).not.toHaveBeenCalled()
      rollLoadouts([kal], { ...on, modules: false }, [], undefined, rng)
      expect(rng.module).toHaveBeenCalledTimes(1)
      expect(spy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
    }
  })
  it('persists only boolean options and defaults legacy installs to off', () => {
    const state = normalizeRendererPersistence(null)
    expect(state.standardLoadout).toEqual(off)
    expect(normalizeRendererPersistence({ ...state, standardLoadout: on }).standardLoadout).toEqual(
      on,
    )
  })
  it('renders generated assignments without account data or levels', () => {
    const html = renderToStaticMarkup(
      createElement(AccountCardLoadout, { progress: null, generated: roll(kal.id) }),
    )
    expect(html).toContain('Selected skill S3')
    expect(html).toContain('PHY-Y module')
    expect(html).not.toContain('locked-card-module-level')
  })
})
