export interface ImportedOperatorLoadout {
  selectedSkill?: { id: string; mastery?: number }
  /** null means explicitly unequipped; absence means unknown. */
  equippedModule?: { id: string; level?: number } | null
}

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const skillId = (value: unknown): value is string =>
  typeof value === 'string' && /^sk(?:chr|com)_[a-z0-9_[\]]{1,120}$/i.test(value)
const moduleId = (value: unknown): value is string =>
  typeof value === 'string' && /^uniequip_[a-z0-9_]{1,120}$/i.test(value)

/** Optional metadata never invalidates otherwise valid account progression. */
export function normalizeOperatorLoadout(value: unknown): ImportedOperatorLoadout {
  if (!record(value)) return {}
  const result: ImportedOperatorLoadout = {}
  const skill = value.selectedSkill
  if (record(skill) && skillId(skill.id))
    result.selectedSkill = {
      id: skill.id,
      ...(Number.isInteger(skill.mastery) &&
      Number(skill.mastery) >= 0 &&
      Number(skill.mastery) <= 3
        ? { mastery: Number(skill.mastery) }
        : {}),
    }
  const module = value.equippedModule
  if (module === null) result.equippedModule = null
  else if (record(module) && moduleId(module.id))
    result.equippedModule = {
      id: module.id,
      ...(Number.isInteger(module.level) && Number(module.level) >= 1 && Number(module.level) <= 3
        ? { level: Number(module.level) }
        : {}),
    }
  return result
}

export function parseOperatorLoadout(value: Record<string, unknown>): ImportedOperatorLoadout {
  const result: ImportedOperatorLoadout = {}
  const index = value.defaultSkillIndex
  if (Number.isInteger(index) && Number(index) >= 0 && Array.isArray(value.skills)) {
    const skill = value.skills[Number(index)]
    if (record(skill))
      Object.assign(
        result,
        normalizeOperatorLoadout({
          selectedSkill: { id: skill.skillId, mastery: skill.specializeLevel },
        }),
      )
  }
  if (Object.prototype.hasOwnProperty.call(value, 'currentEquip')) {
    const id = value.currentEquip
    if (id === null || id === '') result.equippedModule = null
    else if (moduleId(id)) {
      const equip = record(value.equip) ? value.equip[id] : null
      Object.assign(
        result,
        normalizeOperatorLoadout({
          equippedModule: { id, level: record(equip) ? equip.level : undefined },
        }),
      )
    }
  }
  return result
}
