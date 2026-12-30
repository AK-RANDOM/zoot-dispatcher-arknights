import catalog from './catalog.json'

export interface StageDefinition {
  stage: string
  name: string
  mode: string
  eventTitle: string
  condition: string | null
  map: string
  bosses: { id: string; name: string; artwork: string }[]
  modifiers?: { id: string; group: string; label: string; text: string }[]
}

// A stage key identifies one mode. Modifier IDs are local to that key.
export const stages: ReadonlyMap<string, StageDefinition> = new Map(
  Object.entries<StageDefinition>(catalog),
)

export function resolveStage(
  stageId: string,
  modifierIds: readonly string[] = [],
  library?: ReadonlyMap<string, StageDefinition>,
) {
  const definition = stages.get(stageId) ?? library?.get(stageId)
  if (!definition) throw Error('Unknown stage: ' + stageId)
  const { modifiers: options = [], ...stage } = definition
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
  return { ...stage, modifiers }
}
