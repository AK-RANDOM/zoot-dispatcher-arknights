import { operatorIndex } from '../../../../../shared/operators/operatorIndex'
import {
  getDraftOperatorCostForStateWithConfiguration,
  getDraftInteractionCostContributionsWithConfiguration,
  type DraftState,
  type ResolvedDraftConfiguration,
} from '../../../../../shared/draft/draft'
import type { Operator, OperatorDataset } from '../../../../../shared/operators/operator'
import type {
  DraftRulebook,
  DraftRulebookInteraction,
  DraftRulebookSelector,
} from '../../../../../shared/draft/draftRulebook'
import { getDraftRulebookOperatorCostBreakdown } from '../../../../../shared/draft/draftRulebookCost'
import { matchesDraftRulebookSelector } from '../../../../../shared/draft/draftRulebookPool'
export interface OperatorCardInteractionLine {
  id: string
  label: string
  modifier: string
  appliedCost?: number
  partner?: string
  potentialCost?: number
}

export interface OperatorCardInteractionDetails {
  baselineCost: number
  minimumCost: number
  maximumCost: number
  interactions: readonly OperatorCardInteractionLine[]
}

export interface LiveDraftCost extends OperatorCardInteractionDetails {
  currentCost: number
}

// The economy tracks the change to the player's balance. The UI shows spending.
export function draftCostChange(details: Pick<LiveDraftCost, 'baselineCost' | 'currentCost'>) {
  return details.baselineCost - details.currentCost
}

function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}

function compactValues(values: readonly string[], maximum = 3): string {
  if (values.length === 0) return 'Unresolved selector'
  if (values.length <= maximum) return values.join(', ')
  return `${values.slice(0, maximum).join(', ')} +${values.length - maximum}`
}

function operatorNames(ids: readonly string[], dataset: OperatorDataset): string[] {
  const byId = operatorIndex(dataset.operators).byId
  return ids.map((id) => byId.get(id)?.name ?? id)
}

function subclassLabel(id: string, dataset: OperatorDataset): string {
  return dataset.operators.find((operator) => operator.subclass.id === id)?.subclass.name ?? id
}

export function describeDraftRulebookSelector(
  selector: DraftRulebookSelector,
  dataset: OperatorDataset,
): string {
  switch (selector.type) {
    case 'operators':
      return compactValues(operatorNames(selector.operatorIds, dataset))
    case 'rarities':
      return compactValues(selector.rarities.map((rarity) => `${rarity}★`))
    case 'classes':
      return compactValues(
        selector.classes.map(
          (operatorClass) => dataset.classLabels?.[operatorClass] ?? operatorClass,
        ),
      )
    case 'subclasses':
      return compactValues(selector.subclassIds.map((id) => subclassLabel(id, dataset)))
    case 'factions':
      return compactValues(selector.factionIds.map((id) => dataset.factionLabels[id] ?? id))
    case 'races':
      return compactValues(selector.raceIds.map((id) => dataset.raceLabels?.[id] ?? id))
  }
}

export function describeDraftRulebookInteraction(
  interaction: DraftRulebookInteraction,
  dataset: OperatorDataset,
): string {
  switch (interaction.type) {
    case 'anchor':
      return `${describeDraftRulebookSelector(interaction.source, dataset)} → ${describeDraftRulebookSelector(interaction.target, dataset)}`
    case 'progressive':
      return `Progressive • ${describeDraftRulebookSelector(interaction.group, dataset)}`
    case 'threshold': {
      const group = describeDraftRulebookSelector(interaction.group, dataset)
      const anchor = interaction.anchor
        ? ` + ${describeDraftRulebookSelector(interaction.anchor, dataset)}`
        : ''
      return `Threshold ${interaction.threshold} • ${group}${anchor}`
    }
  }
}

function interactionModifierLabel(interaction: DraftRulebookInteraction): string {
  switch (interaction.type) {
    case 'anchor':
      return `${signed(-interaction.modifier)} / connection`
    case 'progressive':
      return interaction.steps
        .map((step) => `${step.memberCount}: ${signed(-step.modifier)}`)
        .join(' · ')
    case 'threshold':
      return `${signed(-interaction.modifier)} at threshold`
  }
}

export function draftRulebookInteractionAffectsOperator(
  interaction: DraftRulebookInteraction,
  operator: Operator,
): boolean {
  switch (interaction.type) {
    case 'anchor':
      return (
        matchesDraftRulebookSelector(operator, interaction.source) ||
        matchesDraftRulebookSelector(operator, interaction.target)
      )
    case 'progressive':
      return matchesDraftRulebookSelector(operator, interaction.group)
    case 'threshold':
      return (
        matchesDraftRulebookSelector(operator, interaction.group) ||
        (interaction.anchor !== undefined &&
          matchesDraftRulebookSelector(operator, interaction.anchor))
      )
  }
}

export function buildRulebookOperatorInteractionDetails(
  rulebook: DraftRulebook,
  operator: Operator,
  dataset: OperatorDataset,
  rangeOperators: readonly Operator[] = dataset.operators,
): OperatorCardInteractionDetails | undefined {
  const affecting = rulebook.interactions.filter((interaction) =>
    draftRulebookInteractionAffectsOperator(interaction, operator),
  )
  if (affecting.length === 0) return undefined

  const cost = getDraftRulebookOperatorCostBreakdown(rulebook, operator, rangeOperators)
  const interactions: OperatorCardInteractionLine[] = affecting.map((interaction) => {
    const line = {
      id: interaction.id,
      label: describeDraftRulebookInteraction(interaction, dataset),
      modifier: interactionModifierLabel(interaction),
    }
    if (interaction.type !== 'anchor') return line
    const other = matchesDraftRulebookSelector(operator, interaction.source)
      ? interaction.target
      : interaction.source
    if (other.type !== 'operators' || other.operatorIds.length !== 1) return line
    return {
      ...line,
      partner: describeDraftRulebookSelector(other, dataset),
      potentialCost: -interaction.modifier,
    }
  })

  return {
    baselineCost: cost.baselineCost,
    minimumCost: cost.minimumCost,
    maximumCost: cost.maximumCost,
    interactions,
  }
}

export function buildLiveRulebookOperatorInteractionDetails(
  rulebook: DraftRulebook,
  operator: Operator,
  dataset: OperatorDataset,
  rangeOperators: readonly Operator[],
  state: Pick<DraftState, 'draftedOperatorIds'>,
  configuration: ResolvedDraftConfiguration,
): LiveDraftCost | undefined {
  const details = buildRulebookOperatorInteractionDetails(
    rulebook,
    operator,
    dataset,
    rangeOperators,
  )
  if (!details) return undefined
  const applied = new Map(
    getDraftInteractionCostContributionsWithConfiguration(state, operator.id, configuration).map(
      (line) => [line.interactionId, -line.modifier] as const,
    ),
  )
  return {
    ...details,
    interactions: details.interactions.map((line) => ({
      ...line,
      appliedCost: applied.get(line.id),
    })),
    currentCost: getDraftOperatorCostForStateWithConfiguration(operator, state, configuration),
  }
}
