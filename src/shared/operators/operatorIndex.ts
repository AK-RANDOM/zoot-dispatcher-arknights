import type { Operator } from './operator.ts'

interface OperatorIndex {
  size: number
  byId: ReadonlyMap<string, Operator>
}

const indices = new WeakMap<readonly Operator[], OperatorIndex>()

/** Immutable dataset arrays own their index. Replacements never inherit cached identities. */
export function operatorIndex(operators: readonly Operator[]): OperatorIndex {
  let index = indices.get(operators)
  if (!index || index.size !== operators.length) {
    const byId = new Map<string, Operator>()
    for (const operator of operators) if (!byId.has(operator.id)) byId.set(operator.id, operator)
    index = { size: operators.length, byId }
    indices.set(operators, index)
  }
  return index
}
