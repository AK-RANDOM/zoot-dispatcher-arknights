import catalog from './catalog.json'
import { resolveStageModifiers, type StageModifier } from './stageModifiers'

export interface StageDefinition {
  stage: string
  name: string
  mode: string
  eventTitle: string
  condition: string | null
  map: string
  bosses: { id: string; name: string; artwork: string }[]
  modifiers?: StageModifier[]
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
  const modifiers = resolveStageModifiers(stageId, options, modifierIds)
  return { ...stage, modifiers }
}
