import { isStarterTabLabel } from '../dispatch/DispatchModeIcon'
import { shareLink } from './shareLinks'
import type { ISOpeningSquad, ISOpeningTheme } from '../../../../shared/is-starter/isStarter'
import type { Operator } from '../../../../shared/operators/operator'

export type SquadShareMode =
  'Standard Mode' | 'Draft Mode' | 'IS Opening' | 'Garrison' | 'Daily Challenge'

export interface OpeningDisplay {
  theme: ISOpeningTheme
  squad: ISOpeningSquad
  voucher: ISOpeningTheme['voucherSets'][number]
  costs: readonly number[]
}

export interface SquadShareResult {
  mode: SquadShareMode
  generatedAt: Date
  members: readonly (Operator | null)[]
  daily?: {
    date: string
    stage: string
    name: string
    mode: string
    event: string
    condition: string
    modifiers: readonly { id: string; label: string; text: string }[]
    mapUrl: string
    bosses: readonly string[]
  }
  overflowStart?: number
  garrison?: {
    name: string
    duplicateOperatorsAllowed: boolean
    stages: {
      name: string
      members: { id: string; name: string; rarity?: number }[]
    }[]
  }
  opening?: {
    display?: OpeningDisplay
    theme: string
    squad: string
    squadIconUrl: string
    voucherSet: string
    voucherSetIconUrl: string
    startingHope?: number
    challengeDate?: string
  }
}

const slotCount = 12
export const squadShareTitle = 'ZOOT Squad Dispatcher'

export const generatedDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export const generatedOn = 'Generated on'

export function squadShareGeneratedLabel(generatedAt: Date): string {
  return `${generatedOn} ${generatedDateFormat.format(generatedAt)}`
}

const dailyISShareLabel = 'Daily IS Run'

export function squadShareLabel({ mode, opening }: SquadShareResult): string {
  if (opening?.challengeDate) return dailyISShareLabel
  if (mode === 'Standard Mode') return 'Standard Dispatch'
  if (mode === 'IS Opening') return isStarterTabLabel
  if (mode === 'Draft Mode') return 'Draft'
  return mode
}

export function startingHopeLabel(hope: number): string {
  return `Starting Hope: ${hope}`
}

export function squadShareDetails({ opening }: SquadShareResult): string[] {
  return opening
    ? [
        ...(opening.challengeDate ? [dailyISShareLabel + ': ' + opening.challengeDate] : []),
        opening.theme,
        opening.squad,
        opening.voucherSet,
        ...(opening.startingHope == null ? [] : [startingHopeLabel(opening.startingHope)]),
      ]
    : []
}

export function formatSquadShareText(result: SquadShareResult): string {
  if (result.garrison) {
    const { name, duplicateOperatorsAllowed, stages } = result.garrison
    return [
      squadShareTitle,
      `Garrison: ${name}`,
      `Cross-stage duplicates: ${duplicateOperatorsAllowed ? 'Allowed' : 'Not allowed'}`,
      ...stages.flatMap((stage, index) => [
        '',
        `${index + 1}. ${stage.name}`,
        ...(stage.members.length
          ? stage.members.map(
              (member, slot) =>
                `  ${slot + 1}. ${member.rarity ? `${member.rarity}* ` : ''}${member.name}`,
            )
          : ['  No operators assigned']),
      ]),
    ].join('\n')
  }
  const { generatedAt, members, opening } = result
  const memberLines = members
    .filter((operator): operator is Operator => operator !== null)
    .map((operator, index) => `${index + 1}. ${operator.rarity}* ${operator.name}`)

  if (result.daily)
    return [
      squadShareTitle,
      'Daily Challenge: ' + result.daily.date,
      ...dailyChallengeShareDetails(result.daily),
      '',
      'Members',
      ...memberLines,
      '',
      shareLink(result),
    ].join('\n')
  return [
    squadShareTitle,
    ...(!opening?.challengeDate
      ? [squadShareLabel(result), squadShareGeneratedLabel(generatedAt)]
      : []),
    ...squadShareDetails(result),
    '',
    'Members',
    ...memberLines,
    ...(opening?.challengeDate ? ['', shareLink(result)] : []),
  ].join('\n')
}

export function squadShareImageSlots({
  mode,
  members,
  overflowStart = members.length,
}: SquadShareResult) {
  const permanent = members.slice(0, overflowStart)
  const count = mode === 'IS Opening' ? 3 : slotCount
  const overflow = members.slice(overflowStart)
  const firstOverflowSlot = count - overflow.length

  return Array.from({ length: count }, (_, index) => {
    const isOverflow = index >= firstOverflowSlot
    return {
      operator: (isOverflow ? overflow[index - firstOverflowSlot] : permanent[index]) ?? null,
      isOverflow,
    }
  })
}

export function dailyChallengeShareDetails(
  daily: NonNullable<SquadShareResult['daily']>,
): string[] {
  return [
    daily.stage + ' - ' + daily.name,
    daily.event,
    'Mode: ' + daily.mode,
    ...(daily.condition ? ['Condition: ' + daily.condition] : []),
    ...daily.modifiers.map((modifier) => modifier.label + ': ' + modifier.text),
    ...(daily.bosses.length ? ['Boss: ' + daily.bosses.join(', ')] : []),
  ]
}
