import { resolveDraftConfiguration } from '../../../../../shared/draft/draft'
import DraftEconomySummary from './DraftEconomySummary'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUILT_IN_DRAFT_RULEBOOKS } from '../../../../../shared/draft/draftRulebook'
import DraftFeatureSummary from './DraftFeatureSummary'

describe('Draft setup feature summary', () => {
  const summary = (name: string) =>
    renderToStaticMarkup(
      <DraftFeatureSummary
        rulebook={BUILT_IN_DRAFT_RULEBOOKS.find((r) => r.identifier.name === name)!}
      />,
    )
  it.each(['Simple Draft', 'Simple Weighted'])('omits the section for %s', (name) => {
    expect(summary(name)).toBe('')
  })
  it.each([
    ['ZOOT Strict', 35, 3],
    ['ZOOT Lax', 55, 4],
    ['Arknights Headhunting', 45, 2],
  ] as const)('uses the selected %s rules', (name, points, rerolls) => {
    const book = BUILT_IN_DRAFT_RULEBOOKS.find((item) => item.identifier.name === name)!
    const economy = renderToStaticMarkup(
      <DraftEconomySummary rules={resolveDraftConfiguration(book.generalRules)} />,
    )
    expect(economy).toContain('Starting points · ' + points)
    expect(economy).not.toContain('★ pick')
    expect(economy).toContain('Hold upkeep</th><td>-1')
    expect(economy).toContain('Forfeit</th><td>+6')
    const html = summary(name)
    expect(html).toContain('<table aria-label="Additional Features">')
    expect(html).toContain('<th scope="col">Description</th>')
    expect(html).toContain('<th scope="row">Economy</th>')
    expect(html).toContain('Start with ' + points + ' points')
    expect(html).toContain('Up to ' + rerolls + ' per draft')
    expect(html).toContain('Forfeit (+6 points)')
    expect(html).toContain('Hold (-3 points)')
    expect(html).not.toContain('Expand')
    expect(html).not.toContain('Overflow')
  })
})
