import type { SquadShareResult } from './squadShare'

export type ShareRoute =
  | { tab: 'daily'; isMode: boolean; date: string }
  | { tab: 'squads'; mode: 'standard' | 'draft' | 'is-opening' | 'garrison' }

export function parseShareLink(hash: string): ShareRoute | null {
  const daily = /^#\/daily\/(standard|is)\/(\d{4}-\d{2}-\d{2})$/.exec(hash)
  if (daily) return { tab: 'daily', isMode: daily[1] === 'is', date: daily[2] }
  const mode = /^#\/dispatch\/(standard|draft|is|garrison)$/.exec(hash)?.[1]
  if (mode === 'standard' || mode === 'draft' || mode === 'garrison' || mode === 'is')
    return { tab: 'squads', mode: mode === 'is' ? 'is-opening' : mode }
  return null
}
export function shareLink(result: SquadShareResult) {
  const base = 'https://zoot-dispatcher.github.io/#/'
  if (result.daily) return base + 'daily/standard/' + result.daily.date
  if (result.opening?.challengeDate) return base + 'daily/is/' + result.opening.challengeDate
  return (
    base +
    'dispatch/' +
    {
      'Standard Mode': 'standard',
      'Draft Mode': 'draft',
      'IS Opening': 'is',
      Garrison: 'garrison',
      'Daily Challenge': 'standard',
    }[result.mode]
  )
}
