export interface StageModifier {
  id: string
  group: string
  label: string
  text: string
}

/** The offline sync and the runtime must accept exactly the same choices. */
export function resolveStageModifiers(
  stageId: string,
  options: readonly StageModifier[] = [],
  modifierIds: readonly string[] = [],
) {
  const selected = new Set<string>()
  const modifiers = modifierIds.map((id) => {
    const option = options.find((entry) => entry.id === id)
    if (!option || selected.has(option.group))
      throw Error('Invalid modifier ' + id + ' for ' + stageId)
    selected.add(option.group)
    return { id, label: option.label, text: option.text }
  })
  if (selected.has('2') && !selected.has('1'))
    throw Error('Level 2 requires Level 1 for ' + stageId)
  return modifiers
}
