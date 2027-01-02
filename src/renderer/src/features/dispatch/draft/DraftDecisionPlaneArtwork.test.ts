import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import DraftForfeitContent from './DraftForfeitContent'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync(new URL('./DraftDecisionPlane.tsx', import.meta.url), 'utf8')
const styles = readFileSync(new URL('./DraftDecisionPlane.css', import.meta.url), 'utf8')

describe('Draft Hold and Forfeit artwork', () => {
  it('renders dedicated artwork on the empty Hold and Forfeit cards', () => {
    expect(source).toContain('<DraftActionArtwork variant="hold" />')
    expect(source).toContain('<DraftActionArtwork variant="forfeit" />')
    expect(source).toContain('className="draft-action-artwork"')
  })

  it('keeps the artwork decorative and behind card content', () => {
    expect(source).toContain('aria-hidden="true"')
    expect(styles).toContain('.draft-action-artwork {')
    expect(styles).toContain('pointer-events: none;')
    expect(styles).toContain('.draft-forfeit-surface__body {\n  position: relative;\n  z-index: 2;')
    expect(styles).toContain('.draft-hold-surface__body {\n  position: relative;\n  z-index: 2;')
  })
})

it('keeps the Forfeit label strip and ZOOT without a price on the locked slot', () => {
  const html = renderToStaticMarkup(
    createElement(DraftForfeitContent, {
      forfeited: true,
      artwork: createElement('img', { alt: 'lock' }),
    }),
  )
  expect(html).toContain('draft-forfeit-surface__body')
  expect(html).toContain('<strong>Forfeited</strong>')
  expect(html).toContain('ZOOT')
  expect(html).not.toContain('draft-operator-price')
  expect(html).not.toContain('End this round')
})
