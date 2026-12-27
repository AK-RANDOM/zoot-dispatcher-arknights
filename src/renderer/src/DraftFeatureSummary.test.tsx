import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUILT_IN_DRAFT_RULEBOOKS } from '../../shared/draftRulebook'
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
    ['Dev Strict', 45, 3],
    ['Dev Lax', 70, 4],
    ['Arknights Headhunting', 55, 2],
  ] as const)('uses the selected %s rules', (name, points, rerolls) => {
    const html = summary(name)
    expect(html).toContain('<table aria-label="Additional Features">')
    expect(html).toContain('<th scope="col">Description</th>')
    expect(html).toContain('<th scope="row">Economy</th>')
    expect(html).toContain('Start with ' + points + ' points')
    expect(html).toContain('Up to ' + rerolls + ' per draft')
    expect(html).toContain('Forfeit (+4 points)')
    expect(html).toContain('Hold (-3 points)')
    expect(html).toContain('Expand (-2 points)')
  })
})
