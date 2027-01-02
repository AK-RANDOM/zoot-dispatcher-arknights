import { describe, expect, it } from 'vitest'
import { normalizeOperatorLoadout, parseOperatorLoadout } from './operatorLoadout'

describe('optional imported operator loadout', () => {
  it('keeps unknown skill/module data absent instead of inventing defaults', () => {
    expect(parseOperatorLoadout({ level: 90 })).toEqual({})
    expect(
      normalizeOperatorLoadout({
        selectedSkill: { id: 'https://example.test/icon' },
        equippedModule: { id: '../module', level: 3 },
      }),
    ).toEqual({})
  })
  it('retains the selected skill, mastery and equipped module level', () => {
    const result = parseOperatorLoadout({
      defaultSkillIndex: 1,
      skills: [{ skillId: 'skchr_test_1' }, { skillId: 'skchr_test_2', specializeLevel: 3 }],
      currentEquip: 'uniequip_002_test',
      equip: { uniequip_002_test: { level: 2 } },
    })
    expect(result).toEqual({
      selectedSkill: { id: 'skchr_test_2', mastery: 3 },
      equippedModule: { id: 'uniequip_002_test', level: 2 },
    })
    expect(normalizeOperatorLoadout(result)).toEqual(result)
  })
  it('distinguishes explicitly unequipped from unknown, and hides malformed levels', () => {
    expect(parseOperatorLoadout({ currentEquip: null })).toEqual({ equippedModule: null })
    expect(
      normalizeOperatorLoadout({
        selectedSkill: { id: 'skchr_test_1', mastery: 99 },
        equippedModule: { id: 'uniequip_002_test', level: -1 },
      }),
    ).toEqual({
      selectedSkill: { id: 'skchr_test_1' },
      equippedModule: { id: 'uniequip_002_test' },
    })
  })
})
