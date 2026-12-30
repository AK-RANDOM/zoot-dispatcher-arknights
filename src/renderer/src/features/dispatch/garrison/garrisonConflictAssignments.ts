import type { Garrison } from '../../../../../shared/garrison/garrison'

// Rebuild only this operator's assignments in original slot order. Preserve other pending removals.
export function setConflictAssignments(
  original: Garrison,
  pending: Garrison,
  operatorId: string,
  keepOn: readonly string[],
): Garrison {
  const selected = new Set(keepOn)
  const originalStages = new Map(original.stages.map((stage) => [stage.id, stage]))
  return {
    ...pending,
    stages: pending.stages.map((stage) => {
      const source = originalStages.get(stage.id)
      if (!source?.operatorIds.includes(operatorId)) return stage
      const operatorIds = source.operatorIds.filter((id) =>
        id === operatorId ? selected.has(stage.id) : stage.operatorIds.includes(id),
      )
      return { ...stage, operatorIds }
    }),
  }
}
