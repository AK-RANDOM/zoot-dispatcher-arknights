import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import RandomOperatorCard from './RandomOperatorCard'
it.each([false, true])(
  'keeps explicit placeholder actions in the locked drawer, constrained=%s',
  (constrained) => {
    const html = renderToStaticMarkup(
      createElement(RandomOperatorCard, {
        slot: 1,
        constraint: { rarities: [], classes: [] },
        constrained,
        onModify: () => {},
        onReset: () => {},
      }),
    )
    expect(html).toContain('locked-card-actions')
    expect(html).toContain('aria-label="Modify squad slot 1"')
    expect(html).toContain('aria-expanded="false"')
    expect(html.match(/<button\b/g)).toHaveLength(constrained ? 3 : 2)
    let depth = 0
    for (const [tag] of html.matchAll(/<\/?button\b[^>]*>/g)) {
      if (tag.startsWith('</')) depth--
      else {
        expect(depth).toBe(0)
        depth++
      }
    }
    expect(depth).toBe(0)
  },
)
describe('Standard placeholder card alignment', () => {
  const css = readFileSync(new URL('./RandomOperatorCard.css', import.meta.url), 'utf8')

  it('uses the same caption inset for constrained and unconstrained placeholders', () => {
    expect(css).toContain('.random-operator-card__caption {')
    expect(css).toContain('left: calc(var(--slot-badge-size, 28px) + 4px)')
    expect(css).toContain('right: var(--slot-caption-right, 4px)')
    expect(css).toContain('--slot-badge-size: 18px')
    expect(css).not.toContain('.random-operator-card.is-constrained .random-operator-card__caption')
  })

  it('anchors Unavailable text to the disabled card box itself', () => {
    const disabledStart = css.indexOf('.squad-grid .disabled-slot {')
    const disabledEnd = css.indexOf('}', disabledStart)
    const disabledRule = css.slice(disabledStart, disabledEnd)

    expect(disabledStart).toBeGreaterThanOrEqual(0)
    expect(disabledRule).toContain('position: relative')
  })
})

it.each([
  [[5], 'var(--rarity-5), var(--rarity-5)'],
  [[3, 6, 4], 'var(--rarity-6), var(--rarity-4), var(--rarity-3)'],
] as const)('paints the preset strip from low to high for %j', (rarities, stops) => {
  const html = renderToStaticMarkup(
    createElement(RandomOperatorCard, {
      slot: 1,
      constraint: { rarities: [...rarities], classes: [] },
      constrained: true,
      onModify: () => {},
      onReset: () => {},
    }),
  )
  expect(html).toContain('linear-gradient(270deg, ' + stops + ')')
})
