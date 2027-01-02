import { readComponentSource as readFileSync } from './readComponentSource'
import { describe, expect, it } from 'vitest'

const read = (name: string): string => readFileSync(new URL(name, import.meta.url), 'utf8')

describe('Standard and Draft UI follow-up', () => {
  it('centers Standard grid and uses an in-app preset naming dialog', () => {
    const layout = read('../features/dispatch/standard/StandardPage.css')
    const standard = read('../features/dispatch/standard/StandardPage.tsx')
    expect(layout).toContain('width: min(100%, 1080px)')
    expect(layout).toContain('margin-inline: auto')
    expect(standard).toContain("mode: 'save' | 'duplicate' | 'rename'")
    expect(standard).not.toContain("window.prompt('Name this squad preset:")
    expect(standard).toContain('<TextInputDialog')
  })

  it('gives Forfeit operator-card hover motion', () => {
    const css = read('../features/dispatch/draft/DraftDecisionPlane.css')
    expect(css).toContain('transform: translateY(-2px)')
    expect(css).not.toContain('outline: 2px solid #fff')
  })

  it('integrates Rulebook selection and protects active Draft navigation', () => {
    const panel = read('../features/dispatch/draft/DraftPage.tsx')
    const session = read('../features/dispatch/draft/DraftSessionView.tsx')
    const app = read('../app/App.tsx')
    expect(panel).toContain('className="draft-rulebook-select"')
    expect(session).toContain("draftOngoing ? 'Finalize' : 'Start Draft'")
    expect(app).toContain('<RetainedDispatchPage')
    expect(app).toContain('Discard this Draft?')
    expect(app).toContain("confirmLabel: 'Discard'")
    expect(app).not.toContain('Abandon')
    expect(app).toContain('Leaving now will discard this Draft and all your picks.')
    expect(app).not.toContain('DRAFT_SESSION_RESET_EVENT')
    expect(panel).toContain("title: 'Discard this Draft?'")
  })

  it('keeps Standard squad icon framing and randomize animation consistent', () => {
    const theme = read('../features/dispatch/standard/StandardPage.css')
    const indicator = read('../components/constraints/SlotClassConstraintIndicator.css')
    const card = read('../components/operators/OperatorCard.tsx')
    expect(read('../components/operators/OperatorCard.css')).toContain('inset: -20% 0 auto;')
    expect(read('../components/operators/OperatorCard.css')).toContain('height: 120%;')
    expect(theme).toContain('.squad-panel .bound-grid--classes .bound-class-icon {')
    expect(theme).toContain('border: 1px solid transparent;')
    expect(read('../features/dispatch/standard/StandardPage.css')).toContain(
      'background: transparent;',
    )
    expect(read('../components/operators/LockedSlotCard.css')).toContain(
      '.slot-locked-card .operator-card {',
    )
    expect(theme).not.toContain(
      '.squad-grid .slot-locked-card .slot-class-constraint-indicator.is-left',
    )
    expect(indicator).toMatch(/\.slot-class-constraint-indicator\.is-left\s*\{\s*left: 8px;/)
    expect(indicator).toContain('.squad-slot > .slot-class-constraint-indicator {\n  top: 11px;')
    expect(indicator).toContain(
      '.squad-slot > .slot-class-constraint-indicator.is-left {\n  left: 11px;',
    )
    expect(card).toContain('setRandomizeReplayKey((current) => current + 1)')
    expect(card).toContain("target.closest('.squad-panel .randomize-button')")
  })
})
