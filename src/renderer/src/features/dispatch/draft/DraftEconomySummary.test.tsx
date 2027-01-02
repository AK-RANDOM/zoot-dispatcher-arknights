import { resolveDraftConfiguration } from '../../../../../shared/draft/draft'
import DraftEconomySummary from './DraftEconomySummary'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUILT_IN_DRAFT_RULEBOOKS } from '../../../../../shared/draft/draftRulebook'

describe('Draft setup economy summary', () => {
  it.each([
    ['ZOOT Strict', 35],
    ['ZOOT Lax', 55],
    ['Arknights Headhunting', 45],
  ] as const)('uses the selected %s rules', (name, points) => {
    const book = BUILT_IN_DRAFT_RULEBOOKS.find((item) => item.identifier.name === name)!
    const economy = renderToStaticMarkup(
      <DraftEconomySummary rules={resolveDraftConfiguration(book.generalRules)} />,
    )
    expect(economy).toContain('Starting points · ' + points)
    expect(economy).not.toContain('★ pick')
    expect(economy).toContain('Hold upkeep</th><td>-1')
    expect(economy).toContain('Forfeit</th><td>+6')
    expect(economy).toContain('Hold</th><td>-3')
    expect(economy).toContain('Reroll</th><td>0')
  })
})
